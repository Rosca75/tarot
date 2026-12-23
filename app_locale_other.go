//go:build !windows

package main

import "os"

// osLocale reads the usual Unix variables, in their order of precedence.
func osLocale() string {
	for _, name := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		if value := os.Getenv(name); value != "" {
			return value
		}
	}
	return ""
}
