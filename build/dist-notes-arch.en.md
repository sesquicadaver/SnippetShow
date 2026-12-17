# Dist notes — Arch / Manjaro / EndeavourOS

> Language: **English** · [Українська (dist-notes-arch.md)](dist-notes-arch.md)

**v0.1 policy (D12):** Arch smoke is **not required** for the tag. Status: **deferred** — after base system readiness (recorded 2026-11-14). Best-effort notes below remain valid.

## Build dependencies

```bash
sudo pacman -S base-devel go npm gtk3 webkit2gtk-4.1
# unversioned webkit2gtk on rolling Arch is obsolete — install webkit2gtk-4.1
go install github.com/wailsapp/wails/v2/cmd/wails@latest
export PATH="$PATH:$(go env GOPATH)/bin"
# clipboard: wl-clipboard or xclip
# terminal: kitty / alacritty / gnome-terminal — or export TERMINAL=…
```

If `pkg-config` sees `webkit2gtk-4.1`, `build/build.sh` adds `-tags webkit2_41`. Rolling `go` is usually ≥ 1.26.

## Runtime dependencies

Running an already-built ELF — GTK/webkit runtime (no `base-devel` / Go / npm / Wails):

```bash
sudo pacman -S gtk3 webkit2gtk-4.1
```

## Build

```bash
./build/build.sh
# artifact: build/bin/SnippetShow
```

## Smoke checklist (P4-17) — deferred

1. [ ] Launch ELF — *deferred (D12)*
2. [ ] First-run scan — *deferred (D12)*
3. [ ] Search (`pacman`-installed utility, e.g. `ls`) — *deferred (D12)*
4. [ ] “Update index” — *deferred (D12)*
5. [ ] Snippet → Copy → Run (`echo ok`) — *deferred (D12)*
6. [ ] Script export `.sh` + executable bit — *deferred (D12)*
7. [ ] JSON backup export/import — *deferred (D12)*

Re-run: after Ubuntu stabilization; tracking `FIX-M9-Arch` in `docs/ROADMAP_FIXES.md`.

## “Packages” catalog

- Source: `pacman -Sl` → `packages` table (D10 / SS-29)
- Empty/stale sync: `sudo pacman -Sy` (D5)

## Known limitations

- AUR packages outside `pacman -Sl` do not appear in the “Packages” catalog.
