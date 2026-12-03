package main

import (
	"encoding/json"
	"go/ast"
	"go/parser"
	"go/token"
	"log"
	"os"
	"sort"
	"strconv"
	"strings"
)

var groups = map[string]bool{
	"TestWorkingBeliefRequiresExplicitTrustAndComposition":     true,
	"TestResidualModeRejectsUnknownBehavior":                   true,
	"TestElasticRankDeltaConfiguration":                        true,
	"TestBackgroundFuzzConfigurationIsBoundedAndCanBeDisabled": true,
}

type task struct {
	Group string
	Args  []string
}

func literals(v *ast.CompositeLit) []string {
	r := make([]string, 0, len(v.Elts))
	for _, e := range v.Elts {
		s, ok := e.(*ast.BasicLit)
		if !ok || s.Kind != token.STRING {
			log.Fatal("expected literal argument")
		}
		str, err := strconv.Unquote(s.Value)
		if err != nil {
			log.Fatal(err)
		}
		r = append(r, str)
	}
	return r
}
func main() {
	f, e := parser.ParseFile(token.NewFileSet(), os.Args[2], nil, 0)
	if e != nil {
		log.Fatal(e)
	}
	var out any
	switch os.Args[1] {
	case "flags":
		set := map[string]bool{}
		ast.Inspect(f, func(n ast.Node) bool {
			call, ok := n.(*ast.CallExpr)
			if !ok || len(call.Args) < 2 {
				return true
			}
			sel, ok := call.Fun.(*ast.SelectorExpr)
			if !ok || !strings.HasSuffix(sel.Sel.Name, "Var") {
				return true
			}
			base, ok := sel.X.(*ast.Ident)
			if !ok || base.Name != "set" {
				return true
			}
			l, ok := call.Args[1].(*ast.BasicLit)
			if !ok || l.Kind != token.STRING {
				log.Fatal("flag key not literal")
			}
			key, e := strconv.Unquote(l.Value)
			if e != nil {
				log.Fatal(e)
			}
			set[key] = true
			return true
		})
		list := make([]string, 0, len(set))
		for k := range set {
			list = append(list, k)
		}
		sort.Strings(list)
		out = list
	case "cases":
		var tasks []task
		found := 0
		for _, d := range f.Decls {
			t, ok := d.(*ast.FuncDecl)
			if !ok || !groups[t.Name.Name] {
				continue
			}
			found++
			ast.Inspect(t.Body, func(n ast.Node) bool {
				switch x := n.(type) {
				case *ast.CallExpr:
					id, ok := x.Fun.(*ast.Ident)
					if !ok || id.Name != "Parse" || len(x.Args) != 1 {
						return true
					}
					if v, ok := x.Args[0].(*ast.CompositeLit); ok {
						tasks = append(tasks, task{t.Name.Name, literals(v)})
					}
				case *ast.RangeStmt:
					if tbl, ok := x.X.(*ast.CompositeLit); ok {
						for _, elt := range tbl.Elts {
							v, ok := elt.(*ast.CompositeLit)
							if !ok {
								log.Fatal("expected literal range case")
							}
							tasks = append(tasks, task{t.Name.Name, literals(v)})
						}
					}
				}
				return true
			})
		}
		if found != len(groups) {
			log.Fatal("missing public test groups")
		}
		out = tasks
	default:
		log.Fatal("arguments must be flags or cases")
	}
	if e = json.NewEncoder(os.Stdout).Encode(out); e != nil {
		log.Fatal(e)
	}
}
