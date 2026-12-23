//go:build !windows

package main

import "os"

// osLocales reads the usual Unix variables. Only the first one that is set
// counts: that is their order of precedence.
func osLocales() []string {
	for _, name := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		if value := os.Getenv(name); value != "" {
			return []string{value}
		}
	}
	return nil
}
