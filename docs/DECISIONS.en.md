# SnippetShow project decisions (D1–D13)

> Language: **English** · [Українська (DECISIONS.md)](DECISIONS.md)

Canonical decision log. D1–D8 — Phase 0 start; D9–D12 — v0.1 product decisions (2026-11-14); **D13** — Favorites / man-gate (2026-11-14). The original spec (`TOR_base.md`) was **removed from the repo** (SS-53); the source of truth for requirements is this file + [`LIVING_SPEC.en.md`](LIVING_SPEC.en.md). Changing any item needs a new entry here and an impact assessment.

| # | Question | Decision | Rationale |
|---|---------|---------|---------------|
| **D1** | Brand / package ID / DB path | **UI name:** SnippetShow; **product subtitle:** Linux Command Wiki & Script Builder (window title); toolbar shows brand only (SS-36d); **DB path:** `~/.local/share/linux-cmd-wiki/wiki.db`; **module / binary:** `snippetshow` / `SnippetShow` | Stable DB path; repo brand visible in the window |
| **D2** | Vanilla JS vs Svelte | **Vanilla JS + minimal CSS** (Vite as bundler only); Svelte — optional upgrade after phase 2 | Less tooling, faster cold start, simpler Wails binding |
| **D3** | UI language | **uk + en** (SS-67): dictionaries `frontend/src/i18n/{uk,en}.js` + Go `internal/i18n`; toolbar switcher; persist `localStorage` (`snippetshow.uiLocale`). **Default:** saved choice → system/UI locale if `uk`/`en` → else **`uk`**. System content (man/whatis/Section) is not translated | Product audience UA; EN for broader access; no mixed chrome |
| **D4** | License | **MIT** (`LICENSE`) | Typical for local OSS desktop utilities |
| **D5** | Empty/stale package cache | “Packages” mode: empty state + hint to refresh cache (`apt update` / `pacman -Sy` / `dnf makecache`); do not crash | UX without invented data |
| **D6** | Man for uninstalled | **No** in MVP: repo summary + install command; man — only for installed (and further — only Favorites, D13) | Avoids parsing missing man pages |
| **D7** | Terminal fallback order | 1) `$TERMINAL` → 2) `x-terminal-emulator` → 3) `gnome-terminal` → 4) `konsole` → 5) `xfce4-terminal` → 6) error with dialog | Explicit final error |
| **D8** | Wails / Go version | **Go ≥ 1.22**; **Wails v2.17.1** raised `go.mod` to **1.26.0** (module requirement) | Canon + actual requirement of latest stable Wails 2.x |
| **D9** | Idle RSS / DoD v0.1 (NFR-01) | **Accept** Idle RSS often > 80 MB (webkit2gtk) as a **known v0.1 limitation**; **do not** block the release tag until ≤80 MB | Host-dependent webview floor; RSS mitigation — post-MVP (POST-06 wontfix-for-v0.1) |
| **D10** | M11: package ≠ command in “Packages” mode | **“Split”** option: separate `packages` vs `programs` model (not only a UX hint and not only a PATH filter) | Removes repo-catalog vs PATH-binary confusion |
| **D11** | POST-01 / DB path change | **Not planned** before public release; D1 path stays; **no** migration for existing installs until then | Path stability for early adopters |
| **D12** | Dist smoke for v0.1 tag | **Ubuntu first** (required checklist); Arch/Fedora — after base system readiness; **best-effort** notes OK and **do not** block the tag | Realistic DoD without waiting for three GUI environments |
| **D13** | Favorites + man-gate (SS-31) | See block below | Fast first-run (names) + explicit man scope |

## D13 — Favorites / man-gate (approved 2026-11-14)

| # | Question | Decision |
|---|---------|---------|
| **D13.1** | First-run / “Installed” | **Names only** for PATH commands; no per-binary PM lookup / whatis at start |
| **D13.2** | Modes | Radio: **Installed** \| **Favorites** \| **Packages** |
| **D13.3** | Man | Only for **favorites** (`is_favorite`); on “Favorite” — parse + write `man_commands` |
| **D13.4** | Click non-favorite in “Installed” | **No man** — card / “Favorite” action only |
| **D13.5** | Unfavorite | **Purge** `man_commands` + reset `man_parsed` |
| **D13.6** | “Favorite” on Packages | **No** — PATH / `programs` table only |
| **D13.7** | UpdateIndex | Diff names/versions; man-parse **only** for favorites (version change / re-favorite) |
| **D13.8** | PM categories | Show **raw** Section/Group from the package manager (no UA dictionary mapping) |
| **D13.9** | When to enrich category | **In background** after the name list (bulk); also warm bootstrap if categories are empty (SS-52) |
| **D13.10** | “No man” | Orthogonal **filter** (not a separate radio mode) |
| **D13.11** | Favorites without man | Allowed: if man absent — wiki warning; do not invent `man_commands` |

D13.1–D13.11 fully close the model for implementation (**SS-32 done**).

## UI chrome (after D13; on `main`)

- Section / letter — **custom** `.toolbar-select` (button+listbox), not native `<select>` (SS-45–47).
- Toolbar densify dual-row; no brand subtitle in the header (SS-36a/d).
- Navigator: Favorites + Name columns; wiki lead description for Favorites (SS-41).
- Single `btn-primary` gold chrome (SS-42); always “Base command” in wiki (SS-44).

## Environment notes

- On Ubuntu 24.04+ Wails builds need tag **`webkit2_41`** (`libwebkit2gtk-4.1-dev`). Wrapper: `build/build.sh`.
- Product is **Linux-only**: do not keep `build/windows/` or `build/darwin/` in the repo.
- Ubuntu smoke: `scripts/ubuntu-dist-smoke.sh` + checklist `build/dist-notes-ubuntu.md` ([EN](../build/dist-notes-ubuntu.en.md)).

## Run / Export threat model (M7 / SAFE-02)

- Wails bindings (`RunCommand`, `RunScript`, `Export*`) trust the local UI process: `confirmed: true` and arbitrary export paths are reachable from DevTools.
- This is the **expected** model for a single-user desktop ELF (not a network service): protection is the confirm dialog in normal UI + safety.Analyze before start; sandbox / RPC auth are out of MVP.
- Export in normal UI goes through `SaveFileDialog` / `OpenFileDialog`; direct `ExportScriptFile`/`ExportBackup(path)` remain for tests and automation.

## Consequences of D9–D13 for the queue

- OPEN Autopilot: hotfix queue empty (`docs/ROADMAP_FIXES.md`); M11 split / FTS@3k / dist smoke / Vite / staticcheck / SS-30…SS-52 — **done**.
- **D13.1–D13.11** approved; implementation — **SS-32 done**.
- POST-01 / POST-06 are not on the path to the public v0.1 tag.
- Arch/Fedora smoke — after base readiness (D12).
