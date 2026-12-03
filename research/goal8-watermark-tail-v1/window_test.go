package watermarktail

import (
	"math"
	"math/rand/v2"
	"testing"
)

func TestSmallestWindow(t *testing.T) {
	for _, tt := range []struct {
		name  string
		parts []int64
		width int
		want  int
		ok    bool
	}{
		{"avoid rewriting merged suffix input", []int64{2, 2, 2, 2, 21, 2, 2, 2}, 4, 0, true},
		{"newest on tie", []int64{2, 2, 2, 2, 2}, 3, 2, true},
		{"no crossing unreadable part", []int64{2, 0, 2, 2}, 3, 0, false},
		{"recover after invalid window", []int64{math.MaxInt64, 5, 1, 1}, 2, 2, true},
		{"inclusive byte budget", []int64{1, compactMaxBytes - 1}, 2, 0, true},
		{"reject combined overflow", []int64{compactMaxBytes, 1}, 2, 0, false},
		{"too few parts", []int64{1}, 2, 0, false},
		{"invalid width", []int64{1, 1}, 1, 0, false},
	} {
		t.Run(tt.name, func(t *testing.T) {
			got, ok := smallestWindow(len(tt.parts), tt.width, func(i int) int64 { return tt.parts[i] })
			if got != tt.want || ok != tt.ok {
				t.Fatalf("got (%d,%t), want (%d,%t)", got, ok, tt.want, tt.ok)
			}
		})
	}
}

func TestSmallestWindowMatchesExhaustive(t *testing.T) {
	rng := rand.New(rand.NewPCG(181, 1439))
	for trial := 0; trial < 1500; trial++ {
		parts := make([]int64, 4+rng.IntN(70))
		for i := range parts {
			parts[i] = (int64(rng.IntN(70)) - 2) << 21
		}
		width := 2 + rng.IntN(3)
		first := max(0, len(parts)-compactScanParts)
		want, valid, best := 0, false, int64(compactMaxBytes+1)
		for i := first; i+width <= len(parts); i++ {
			var total int64
			ok := true
			for _, b := range parts[i : i+width] {
				ok = ok && b > 0 && b <= compactMaxBytes-total
				if !ok {
					break
				}
				total += b
			}
			if ok && total <= best {
				want, valid, best = i, true, total
			}
		}
		visits := 0
		got, ok := smallestWindow(len(parts), width, func(i int) int64 {
			if i < first || i >= len(parts) {
				t.Fatalf("out-of-window read at %d", i)
			}
			visits++
			return parts[i]
		})
		if got != want || ok != valid || visits != len(parts)-first {
			t.Fatalf("trial %d: got (%d,%t), want (%d,%t); visits %d", trial, got, ok, want, valid, visits)
		}
	}
}
