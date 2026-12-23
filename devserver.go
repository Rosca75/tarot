//go:build devserver

// =============================================================================
// devserver.go — the same App served over HTTP (build tag devserver)
// =============================================================================
//
// For development and browser tests only: it lets an ordinary browser play,
// without a Wails window.
//
//   go run -tags devserver . -addr 127.0.0.1:8787 -data /tmp/tarot-data
//
// static/ is read from disk on every request, so that a reload shows the last
// version of the files. Each App method is POST /api/<Method>, with the
// arguments as a JSON array, exactly what static/js/api.js sends. A game is
// reproducible with Config.seed. This file is never part of the desktop app.
// =============================================================================

package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"mime"
	"net/http"
	"reflect"
)

// maxBody is far more than any call needs.
const maxBody = 1 << 16

// main parses the flags and serves until the process is stopped.
func main() {
	addr := flag.String("addr", "127.0.0.1:8787", "address to listen on")
	data := flag.String("data", "", "data directory (default: the application's)")
	flag.Parse()

	log.Printf("[devserver] http://%s", *addr)
	log.Fatal(http.ListenAndServe(*addr, newHandler(NewApp(*data), "static")))
}

// newHandler serves the frontend from dir and the methods of app under /api/.
func newHandler(app *App, dir string) http.Handler {
	mux := http.NewServeMux()
	files := http.FileServer(http.Dir(dir))
	mux.Handle("/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
		r.Header.Del("If-Modified-Since")
		files.ServeHTTP(w, r)
	}))
	mux.HandleFunc("POST /api/{method}", func(w http.ResponseWriter, r *http.Request) {
		serveCall(app, w, r)
	})
	return mux
}

// serveCall calls one exported method of App by name. The JSON content type is
// required: a page of another site cannot send it without a CORS preflight,
// which this server never accepts.
func serveCall(app *App, w http.ResponseWriter, r *http.Request) {
	if kind, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type")); kind != "application/json" {
		http.Error(w, "content type must be application/json", http.StatusUnsupportedMediaType)
		return
	}
	method := reflect.ValueOf(app).MethodByName(r.PathValue("method"))
	if !method.IsValid() {
		http.Error(w, "unknown method", http.StatusNotFound)
		return
	}
	args, err := decodeArgs(method.Type(), http.MaxBytesReader(w, r.Body, maxBody))
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	out := method.Call(args)
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	if len(out) == 0 {
		fmt.Fprint(w, "null")
		return
	}
	if err := json.NewEncoder(w).Encode(out[0].Interface()); err != nil {
		log.Printf("[devserver] %s: %v", r.PathValue("method"), err)
	}
}

// decodeArgs reads the JSON array of arguments into the types of the method.
func decodeArgs(kind reflect.Type, body io.Reader) ([]reflect.Value, error) {
	var raw []json.RawMessage
	if err := json.NewDecoder(body).Decode(&raw); err != nil && err != io.EOF {
		return nil, fmt.Errorf("the body must be a JSON array: %w", err)
	}
	if len(raw) != kind.NumIn() {
		return nil, fmt.Errorf("%d arguments, want %d", len(raw), kind.NumIn())
	}
	args := make([]reflect.Value, len(raw))
	for i, text := range raw {
		value := reflect.New(kind.In(i))
		if err := json.Unmarshal(text, value.Interface()); err != nil {
			return nil, fmt.Errorf("argument %d: %w", i+1, err)
		}
		args[i] = value.Elem()
	}
	return args, nil
}
