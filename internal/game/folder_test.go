package game

import (
	"os"
	"os/exec"
	"runtime"
	"testing"
)

// lockFolder makes dir refuse new files until the returned function is called.
// On Windows the read-only bit of a folder means nothing: only a "deny" entry in
// its access list (WD = add a file, AD = add a folder) really forbids writing.
// *S-1-1-0 is "Everyone" whatever the language of Windows.
func lockFolder(t *testing.T, dir string) (unlock func()) {
	t.Helper()
	if runtime.GOOS != "windows" {
		if os.Getuid() == 0 {
			t.Skip("the root user can always write")
		}
		os.Chmod(dir, 0o500)
		return func() { os.Chmod(dir, 0o700) }
	}
	icacls := func(args ...string) {
		if out, err := exec.Command("icacls", append([]string{dir}, args...)...).CombinedOutput(); err != nil {
			t.Fatalf("icacls %v: %v\n%s", args, err, out)
		}
	}
	icacls("/deny", "*S-1-1-0:(WD,AD)")
	return func() { icacls("/remove:d", "*S-1-1-0") }
}
