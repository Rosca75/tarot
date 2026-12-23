//go:build windows

package main

import (
	"unsafe"

	"golang.org/x/sys/windows"
)

// getUserDefaultLocaleName is not wrapped by x/sys: we look it up in kernel32.
var getUserDefaultLocaleName = windows.NewLazySystemDLL("kernel32.dll").
	NewProc("GetUserDefaultLocaleName")

// localeNameMax is LOCALE_NAME_MAX_LENGTH in the Windows headers.
const localeNameMax = 85

// osLocale asks Windows for the user's locale, for instance "fr-FR".
func osLocale() string {
	if getUserDefaultLocaleName.Find() != nil {
		return ""
	}
	var buf [localeNameMax]uint16
	n, _, _ := getUserDefaultLocaleName.Call(uintptr(unsafe.Pointer(&buf[0])), localeNameMax)
	if n == 0 {
		return ""
	}
	return windows.UTF16ToString(buf[:])
}
