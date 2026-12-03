package main

import (
	"encoding/json"
	"log"
	"os"
	"time"
)

type task struct {
	ID   string
	Args []string
}
type decision struct{ ID, Outcome string }

func main() {
	var tasks []task
	if e := json.NewDecoder(os.Stdin).Decode(&tasks); e != nil {
		log.Fatal(e)
	}
	out := make([]decision, 0, len(tasks))
	t := time.Now()
	for _, q := range tasks {
		outcome := "accept"
		if _, e := Parse(q.Args); e != nil {
			outcome = "reject"
		}
		out = append(out, decision{q.ID, outcome})
	}
	data := struct {
		Decisions []decision
		ParseNS   int64
	}{out, time.Since(t).Nanoseconds()}
	if e := json.NewEncoder(os.Stdout).Encode(data); e != nil {
		log.Fatal(e)
	}
}
