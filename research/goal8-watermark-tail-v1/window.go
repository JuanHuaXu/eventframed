package watermarktail

const (
	compactScanParts = 32
	compactMaxBytes  = 128 << 20
)

// smallestWindow plans over size metadata only. The caller must still
// validate the selected parts and recheck authority before publication.
func smallestWindow(parts, width int, bytesAt func(int) int64) (start int, found bool) {
	if width < 2 || width > 4 || parts < width {
		return 0, false
	}
	first := max(0, parts-compactScanParts)
	bestBytes := int64(compactMaxBytes + 1)
	var ring [4]int64
	var total int64
	invalid := 0
	for i := first; i < parts; i++ {
		slot := (i - first) % width
		if i-first >= width {
			if ring[slot] == 0 {
				invalid--
			}
			total -= ring[slot]
		}
		b := bytesAt(i)
		if b <= 0 || b > compactMaxBytes {
			invalid++
			b = 0
		}
		ring[slot] = b
		total += b
		if i-first+1 >= width && invalid == 0 && total <= bestBytes && total <= compactMaxBytes {
			start, found, bestBytes = i-width+1, true, total
		}
	}
	return start, found
}
