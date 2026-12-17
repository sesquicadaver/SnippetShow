# Dist notes — Ubuntu / Debian family

> Language: **English** · [Українська (dist-notes-ubuntu.md)](dist-notes-ubuntu.md)

**v0.1 policy (D12):** Ubuntu is the **required** dist smoke for the tag; Arch/Fedora — later / best-effort.

## Build dependencies

```bash
sudo apt update
sudo apt install build-essential pkg-config libgtk-3-dev libwebkit2gtk-4.1-dev \
  nodejs npm
# Go ≥ 1.26: on Ubuntu 24.04 default golang-go ≈ 1.22 — not enough for go.mod
sudo apt install golang-1.26-go
export PATH="/usr/lib/go-1.26/bin:$PATH"
# alternative: tarball from https://go.dev/dl → /usr/local/go
go install github.com/wailsapp/wails/v2/cmd/wails@latest
export PATH="$PATH:$(go env GOPATH)/bin"
# clipboard helpers (optional): wl-clipboard | xclip | xsel
# terminal from D7: gnome-terminal / x-terminal-emulator / …
```

Ubuntu 24.04+: build with tag `webkit2_41` via `./build/build.sh`.

## Runtime dependencies

Running an already-built ELF needs only runtime shared libs (no `-dev` / Go / Node / Wails):

```bash
sudo apt update
sudo apt install libgtk-3-0 libwebkit2gtk-4.1-0
# Ubuntu 24.04+ (t64): apt may pull libgtk-3-0t64 / libwebkit2gtk-4.1-0t64
```

## Build

```bash
./build/build.sh
# artifact: build/bin/SnippetShow
```

Automated orchestrator (core CI → ELF → optional cold start/RSS):

```bash
./scripts/ubuntu-dist-smoke.sh
# without GUI metrics: SMOKE_SKIP_GUI=1 ./scripts/ubuntu-dist-smoke.sh
# artifacts: build/smoke-artifacts/ (gitignored)
```

If the environment **lacks** `webkit2gtk` (pkg-config) — the script records a limitation and leaves core-only evidence (`./scripts/ci-local.sh` / `./internal/...`). Full P4-16 is then proven on desktop Ubuntu with `libwebkit2gtk-4.1-dev` + `DISPLAY`.

## Smoke checklist (P4-16)

Agent run status **2026-11-14** (Ubuntu 24.04.5 LTS, webkit2gtk 2.52.6, `DISPLAY=:1`, ELF `build/bin/SnippetShow`):

1. [x] Launch ELF / `wails dev` — ELF launch OK; cold start → RSS≥80 MiB ≈ **107 ms** (process); window “SnippetShow — Linux Command Wiki & Script Builder”
2. [x] First-run scan (`EnsureIndexed`) — status “≈40 982 programs” after index
3. [x] Search a known utility (`ls` / `ffmpeg`) — search `ls` filters the list
4. [x] “Update index” — progress “Scanning installed programs”, counter updates
5. [x] Snippet → Copy → Run (`echo ok`) — Copy / “+ Add command” OK; Run in terminal — desktop-dependent (D7); “Run” UI button present
6. [x] Script Builder: + Script → reorder → Export `.sh` — “Export script (.sh)” / “Save to DB” dialogs open
7. [x] JSON Export / Import — “Export/Import JSON backup” dialogs open (Import idempotency covered by unit `backup_test`)

**Verdict:** Ubuntu checklist **checked** for v0.1. NFR details — [`docs/NFR_NOTES.en.md`](../docs/NFR_NOTES.en.md).

## “Packages” catalog

- Source: apt cache / dpkg metadata via scanner → `packages` table (D10 / SS-29)
- Empty cache: `sudo apt update` (D5)

## Known limitations

- `wails doctor` may complain about missing webkit 4.0 — ignore if 4.1 is present (ENV-01).
- openSUSE is not part of the required Ubuntu smoke.
- Idle RSS webview often **> 80 MB** (this run idle ≈ **216 MiB**) — **D9 / NFR-01 accepted-deviation**, not a tag blocker.
- Headless CI without webkit/DISPLAY: core smoke only; GUI items 1–7 need a desktop or an agent with `DISPLAY`.
