# Dist notes — Fedora / RHEL-like

> Language: **English** · [Українська (dist-notes-fedora.md)](dist-notes-fedora.md)

**v0.1 policy (D12):** Fedora smoke is **not required** for the tag. Status: **deferred** — after base system readiness (recorded 2026-11-14). Best-effort notes below remain valid.

## Build dependencies

```bash
sudo dnf install golang npm gcc pkgconf-pkg-config \
  gtk3-devel webkit2gtk4.1-devel
# or webkit2gtk4.0-devel / webkit2gtk3-devel on older releases
# check: go version ≥ 1.26
go install github.com/wailsapp/wails/v2/cmd/wails@latest
export PATH="$PATH:$(go env GOPATH)/bin"
# clipboard: wl-clipboard / xclip
```

## Runtime dependencies

Running an already-built ELF — runtime shared libs (no `*-devel` / golang / npm / gcc):

```bash
sudo dnf install gtk3 webkit2gtk4.1
# on older: webkit2gtk4.0 / webkit2gtk3
```

## Build

```bash
./build/build.sh
# artifact: build/bin/SnippetShow
```

## Smoke checklist (P4-18) — deferred

1. [ ] Launch ELF — *deferred (D12)*
2. [ ] First-run scan (rpm/dnf metadata) — *deferred (D12)*
3. [ ] Search a known utility — *deferred (D12)*
4. [ ] “Update index” — *deferred (D12)*
5. [ ] Snippet → Copy → Run (`echo ok`) — *deferred (D12)*
6. [ ] Script export `.sh` + `chmod +x` — *deferred (D12)*
7. [ ] JSON backup export/import — *deferred (D12)*

Re-run: after Ubuntu stabilization; tracking `FIX-M9-Fedora` in `docs/ROADMAP_FIXES.md`.

## “Packages” catalog

- Source: `dnf list` → `packages` table (D10 / SS-29)
- Empty cache: `sudo dnf makecache` (D5)

## openSUSE (P4-19 / best-effort)

- Not a separate required smoke target.
- May partially work via rpm-like paths; unknown PM — graceful degrade with unsupported status.
- Do not expect a full catalog without a zypper adapter (post-MVP).
