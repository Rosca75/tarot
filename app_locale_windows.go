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

// osLocales lists the languages in which Windows is displayed, the preferred one
// first, for instance "en-GB", "fr-FR". The regional format comes last: it only
// says how dates and numbers are written, and many people in Luxembourg or
// Switzerland use an English Windows with a French or German format.
func osLocales() []string {
	list, err := windows.GetUserPreferredUILanguages(windows.MUI_LANGUAGE_NAME)
	if err != nil {
		list = nil
	}
	return append(list, regionalFormat())
}

// regionalFormat asks Windows for the regional format, for instance "fr-LU".
func regionalFormat() string {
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
