//go:build devserver

package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestDevserver(t *testing.T) {
	h := newHandler(NewApp(t.TempDir()), "static")
	call := func(method, path, kind, body string) (int, string) {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		r.Header.Set("Content-Type", kind)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w.Code, w.Body.String()
	}
	const js = "application/json"
	for _, c := range []struct {
		path, kind, body string
		status           int
		contains         string
	}{
		{"/api/Bootstrap", js, "[]", 200, `"hasSave":false`},
		{"/api/NewGame", js, `[{"players":5,"level":2,"deals":1,"coach":false,"seed":4}]`, 200, `"gameStart"`},
		{"/api/Advance", js, "[]", 200, `"deal"`},
		{"/api/Discard", js, `[["S1","S2"],false]`, 200, `"error":"`},
		{"/api/Play", js, `["ZZ",""]`, 400, "argument 1"},
		{"/api/Play", js, `[]`, 400, "want 2"},
		{"/api/Quit", js, "[]", 200, "null"},
		{"/api/startup", js, "[null]", 404, "unknown"},
		{"/api/Bootstrap", "text/plain", "[]", 415, "content type"},
	} {
		status, body := call("POST", c.path, c.kind, c.body)
		if status != c.status || !strings.Contains(body, c.contains) {
			t.Errorf("%s %s: %d %.200s", c.path, c.body, status, body)
		}
	}
	if status, body := call("GET", "/", "", ""); status != http.StatusOK || !strings.Contains(body, "<") {
		t.Errorf("index: %d", status)
	}
}
