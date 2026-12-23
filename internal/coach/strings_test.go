package coach

import (
	"fmt"
	"maps"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"testing"
)

const texts = "../../static/js/i18n/"

var languages = []string{"fr", "en", "de", "es"}

// readTexts returns the strings of the coach in one language.
func readTexts(t *testing.T, language string) map[string]string {
	t.Helper()
	file, err := os.ReadFile(texts + language + "/coach.js")
	check(t, err)
	list := map[string]string{}
	for _, m := range regexp.MustCompile(`(?m)^\s*'([\w.]+)':\s*'((?:[^'\\]|\\.)*)',`).FindAllStringSubmatch(string(file), -1) {
		list[m[1]] = m[2]
	}
	return list
}

// saidCodes extracts the codes from the source of the package.
func saidCodes(t *testing.T) map[string]bool {
	t.Helper()
	used := map[string]bool{}
	files, err := filepath.Glob("*.go")
	check(t, err)
	for _, name := range files {
		if strings.HasSuffix(name, "_test.go") {
			continue
		}
		source, err := os.ReadFile(name)
		check(t, err)
		for _, m := range regexp.MustCompile(`(?:say|chanceIdea)\("(\w+)"`).FindAllStringSubmatch(string(source), -1) {
			used[m[1]] = true
		}
		for _, m := range regexp.MustCompile(`codes := \[4\]string\{(.*)\}`).FindAllStringSubmatch(string(source), -1) {
			for _, code := range strings.Split(m[1], ", ") {
				used[strings.Trim(code, `"`)] = true
			}
		}
	}
	return used
}

// TestCatalogue compares the codes used in the package with the catalogue.
func TestCatalogue(t *testing.T) {
	used := saidCodes(t)
	for code := range used {
		if _, ok := catalogue[code]; !ok {
			t.Errorf("%s is said but not in the catalogue", code)
		}
	}
	for code := range catalogue {
		if !used[code] {
			t.Errorf("%s is in the catalogue but never said", code)
		}
	}
	for code := range basics {
		if !used[code] {
			t.Errorf("unknown code %s in basics", code)
		}
	}
}

// TestEveryReasonHasItsTexts checks the texts of the four languages.
func TestEveryReasonHasItsTexts(t *testing.T) {
	for _, language := range languages {
		list := readTexts(t, language)
		for code := range catalogue {
			text, ok := list["coach.reason."+code]
			if !ok {
				t.Errorf("%s: no text for %s", language, code)
				continue
			}
			names := []string{}
			for _, m := range regexp.MustCompile(`\{(\w+)\}`).FindAllStringSubmatch(text, -1) {
				names = append(names, m[1])
			}
			want := paramNames(code)
			slices.Sort(want)
			slices.Sort(names)
			if !slices.Equal(want, slices.Compact(names)) {
				t.Errorf("%s: %s has parameters %v, the text uses %v", language, code, want, names)
			}
		}
		for key := range list {
			if code, ok := strings.CutPrefix(key, "coach.reason."); ok && !slices.Contains(codes(), code) {
				t.Errorf("%s: %s is never used", language, key)
			}
		}
		for _, key := range []string{"verdict.great", "verdict.ok", "verdict.mistake", "phase.bidding.bid", "phase.calling.call",
			"phase.discarding.discard", "phase.announcing.announce", "phase.playing.lead", "phase.playing.follow"} {
			if list["coach."+key] == "" {
				t.Errorf("%s: no text for coach.%s", language, key)
			}
		}
	}
}

// codes lists the catalogue.
func codes() []string { return slices.Collect(maps.Keys(catalogue)) }

// badReason tells what is wrong with a reason, "" if nothing is.
func badReason(r Reason, seat, players int) string {
	names := paramNames(r.Code)
	if _, ok := catalogue[r.Code]; !ok {
		return "unknown code " + r.Code
	}
	if len(names) != len(r.Params) {
		return fmt.Sprintf("%s: parameters %v", r.Code, r.Params)
	}
	for _, name := range names {
		if !validParam(name, r.Params[name], seat, players) {
			return fmt.Sprintf("%s: %s = %v", r.Code, name, r.Params[name])
		}
	}
	return ""
}

// validParam checks the type and the range of a parameter.
func validParam(name string, value any, seat, players int) bool {
	text, isText := value.(string)
	number, isNumber := value.(int)
	switch name {
	case "card", "best", "lost":
		return isText && regexp.MustCompile(`^([SHDC]([1-9]|1[0-4])|T([1-9]|1\d|2[01])|EX)$`).MatchString(text)
	case "suit":
		return isText && regexp.MustCompile(`^[SHDC]$`).MatchString(text)
	case "suits":
		list, ok := value.([]string)
		return ok && len(list) >= 2 && regexp.MustCompile(`^[SHDC]+$`).MatchString(strings.Join(list, ""))
	case "bid":
		return slices.Contains([]string{"petite", "garde", "gardeSans", "gardeContre"}, text)
	case "player":
		return isNumber && number >= 0 && number < players && number != seat
	case "percent":
		return isNumber && number >= 0 && number <= 100
	case "trumps":
		return isNumber && number >= 0 && number <= 21
	case "n", "points", "average":
		return isNumber && number >= 1 // texts in the plural: see TestPlurals
	}
	return false
}

// TestEveryCodeHasItsSituation: each code of the catalogue has its made-up situation above.
func TestEveryCodeHasItsSituation(t *testing.T) {
	if len(covered) < 20 {
		t.Skip("needs the other tests")
	}
	for code := range catalogue {
		if !covered[code] {
			t.Errorf("no situation tests %s", code)
		}
	}
}
