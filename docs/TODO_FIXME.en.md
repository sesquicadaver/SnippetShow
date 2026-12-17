# TODO / FIXME — stubs and defects found

> Language: **English** · [Українська (TODO_FIXME.md)](TODO_FIXME.md)

Anti-stub rule: stubs are allowed only as temporary Phase markers recorded here. Do not leave them on the MVP release path. Requirements canon: [`DECISIONS.en.md`](DECISIONS.en.md) + [`LIVING_SPEC.en.md`](LIVING_SPEC.en.md) (`TOR_base.md` removed, SS-53).

## Closed in Phase 1

| ID | Module | What | Status |
|----|--------|----|--------|
| STUB-01 | `internal/db` | Open/schema/FTS/CRUD | done |
| STUB-02 | `internal/scanner` | DetectPM, ScanInstalled, catalog | done |
| STUB-03 | `internal/manparser` | Summary, RawMan, ParseOptions, pool | done |
| STUB-04 | `internal/index` | FirstRun / UpdateIndex / ParseProgram | done |

## Closed in Phase 2

| ID | Module | What | Status |
|----|--------|----|--------|
| STUB-10 | `frontend/src/ui` | Read-only Wiki: toolbar / navigator / man / Raw Man | done |

## Closed in Phase 3

| ID | Module | What | Status |
|----|--------|----|--------|
| STUB-05 | `internal/clipboard` | `Copy` (wl-copy / xclip / xsel + Wails ClipboardSetText) | done |
| STUB-06 | `internal/terminal` | `Detect`, `Run` (D7 + argv templates) | done |
| STUB-07 | `internal/safety` | `Analyze` (rm -rf / dd / mkfs / sudo) | done |
| STUB-11 | `frontend` Wiki actions | Copy / Run / + Script | done |
| STUB-12 | `frontend` “My commands” | Snippet CRUD + FTS sync | done |

## Closed in Phase 4

| ID | Module | What | Status |
|----|--------|----|--------|
| STUB-08 | `internal/backup` | `Export` / `Import` (`version: 1`, merge) | done |
| STUB-09 | `internal/scriptbuilder` | reorder / Generate / WriteExecutable / ApplyBody | done |
| STUB-13 | `frontend` Script Builder | right panel, editor, save/export/run, DnD | done |

## Hotfix (after code review)

| ID | Description | Status |
|----|------|--------|
| H2 | Safety bypass path-prefix / `env` wrappers (`/usr/bin/sudo`, `/bin/rm -rf`, …) | **done** — command-word + wrap/path in `internal/safety` |
| H1 | `ParseOnUpdate` not enabled → no man reparse on version change | **done** — `index.New` sets the flag; FirstRun without mass parse |
| M1 | `ParseMany` pool not wired in index | **done** — `parseMany` in UpdateIndex |
| H3 | Script Builder drops blank lines on commit | **done** — `ApplyBody` vs dense `SetLines`; L7 inner `#!` kept |
| H4 | Catalog sync: per-package upsert + FTS → hang | **done** — `UpsertCatalogProgramsBatch` (chunk 500, deferred FTS) |

## Medium cycle (after hotfix)

| ID | Description | Status |
|----|------|--------|
| M5 | `RunScript` does not clean temp `snippetshow-script-*` | **done** — scrub on error + grace/stale |
| M2 | `GetProgram` silently ignores `ParseProgram` error | **done** — `parseWarning` in response + UI |
| M3 | No cancel for UpdateIndex / catalog | **done** — `CancelIndex` + toolbar button |
| M4 | `ListPrograms` FTS does N+1 `GetProgramByID` | **done** — columns in `SearchHit` |
| L1 | Uncheck man → does not remove from draft | **done** — `RemoveFromScript` |
| M7 | Confirm gate trust-UI (DevTools `confirmed`) | **documented** — SAFE-02 / DECISIONS |
| SS-20 | Run argv from man: comma in flag (`--audible,` / `-a, --all`) | **done** — `NormalizeFlagList` + `normalizeManFlag` in Wiki Run/Copy/Script |
| SS-21 | Run from BASH editor: blur→repaint lost edits; 2ping without host = usage/help | **done** — mousedown keep-focus + SetScriptBody before RunScript; Builder hint |
| SS-23 | Program list scroll → list vanishes | **done** — scroll paint from `host._navState` (not first-render closure); `navigator_test.mjs` |
| SS-27 | UI lag ~2 s on list click | **done** — removed `reloadList` from `selectProgram`; two-phase GetProgram; `shell_select_test.mjs` |
| SS-25 | Run `[ --help` → bash `[: missing ]'` | **done** — `shellSafeProgram` + `ResolveBuiltinShadows` → `/usr/bin/[` |
| SS-26 | Man brace options (`-ao{a\|s\|t\|u}`) undecoded | **done** — `ExpandBraceAlternatives` + Wiki `expandBraceOptions` |
| SS-28 | `staticcheck` optional / skipped in CI | **done** — required install+run in Actions and `ci-local` (FIX-L4) |
| SS-29 | Package ≠ command in “All” mode (M11 / D10) | **done** — `packages` table + mode all; PATH stays in `programs` |
| SS-30 | Pauses/focus loss in search; slow BASH editor input | **done** — incremental toolbar/builder; soft list reload; rAF highlight; `ui_input_lag_test.mjs` |
| SS-31 | “Favorites” + man-gate model (+ categories / no man) | **done** — D13.1–D13.11 in `DECISIONS`; raw Section; category in background; “No man” filter |
| SS-32 | Favorites / man-gate / Section / “No man” implementation | **done** — schema v3; names-only FirstRun; SetFavorite; bulk enrich; UI modes+filters |
| SS-33 | Missing “Favorite” checkbox after #28 | **done** (investigation) — was ★ only; see store `favorites-checkbox-missing.md` |
| SS-34 | Explicit “Favorite” / “Favorited” control in list | **done** — checkbox+label + “Favorite” column; SetFavorite unchanged |
| SS-35 | Build artifacts in git | **done** — untrack `frontend/wailsjs/`, `package.json.md5`; strengthened `.gitignore` |
| SS-36a | Dense dual-row toolbar | **done** — `grid-template-areas`; compact A–Z; thin progress; patchToolbar unchanged |
| SS-36d | Brand subtitle + alphabet strip | **done** — “SnippetShow” only; letter = `<select>` (A–Z / 0–9) |
| SS-36b | UpdateIndex names-first + background enrich | **done** — batch name upsert; EnrichMetadata background; soft bootstrap |
| SS-40 | Empty list / Loading during index; toolbar sprawl | **done** — list paint before enrich; WAL reads; toolbar composition |
| SS-41 | Navigator: “Status”/“Summary” squeeze NAME; description duplicates wiki | **done** — Favorites+Name only; lead description in wiki (Favorites before man) |
| SS-42 | Mixed button chrome (gold Save vs dark Copy/toolbar) | **done** — one `btn-primary`; kill `btn-accent`; toolbar override does not mute primary/danger |
| SS-43 | Section / letter `<select>` white on dark UI | **done** — `color-scheme: dark`; `appearance: none` + `--bg-elev` / `--ink`; option tokens |
| SS-44 | Without man flags cannot + Script | **done** — always “Base command” row (checkbox/Copy/Run/+ Script) above flags |
| SS-45 | Section/letter `<select>` stay white (WebKitGTK) | **done** — custom `.toolbar-select` (button+listbox); native select removed |
| SS-46 | Custom toolbar selects do not open | **done** — `.toolbar` overflow:visible; pointerdown toggle; skip patch while open |
| SS-47 | Letter/Section menu click-through → programs list | **done** — `.toolbar` z-index above `.app-body`; option pointerdown + eatNextClick |
| SS-52 | Section filter only “All sections” on warm DB | **done** — bootstrap `queueEnrich` when categories empty (not only `added > 0`) |
| SS-53 | Docs refresh: remove `TOR_base.md`, rewrite README, branch hygiene | **done** — canon: DECISIONS / LIVING_SPEC / ROADMAP / TODO / NFR |
| SS-67 | Bilingual docs + UI uk/en | **done** — `i18n` FE+Go; switcher; README.md / README.en.md; D3 updated |
| SS-68 | EN screenshot in README.en.md | **done** — `Screenshots/Scr1.en.png` (EN chrome); README.en.md references it |
| SS-69 | Not all documentation bilingual | **done** — EN pairs for docs/ + dist-notes; cross-links; README.en points to EN docs |

## Known Core / Wiki / Builder limitations

| ID | Description | Note |
|----|------|---------|
| CORE-01 | Man regex covers typical OPTIONS/FLAGS; complex man — via Raw Man | improve corpus iteratively |
| SAFE-01 | Safety does not parse shell AST; wrappers outside `env/command/nice/nohup` and `$CMD` — known limitation | ROADMAP backlog |
| SAFE-02 | Confirm gate on UI side: `confirmed: true` from DevTools bypasses dialog (Wails trust-UI) | by design for local desktop; see DECISIONS |
| CORE-02 | Repo catalog apt/pacman/dnf — soft-fail on empty cache (D5) | OK; UI shows hint |
| UI-05 | ExportScriptFile/ExportBackup accept path from JS (not dialog only) | local trust boundary; UI uses dialog |
| CORE-03 | PM metadata lookup may miss package for `/usr/local` binaries | summary from whatis / empty package |
| UI-01 | Full apt-catalog sync can be long on very large mirrors | progress + batch FTS (H4) + cancel (M3); see `NFR_NOTES` catalog |
| UI-02 | Copy depends on Wails clipboard or wl-copy/xclip/xsel | toast with error if no path available |
| UI-03 | Run needs a terminal from D7 installed | dialog/toast on ErrNotFound |
| UI-04 | Bash highlight in Builder — minimal (shebang/comments/strings/keywords) | no heavy editor-lib (NFR RAM) |
| UI-06 | Man/whatis/PM Section and package descriptions stay in OS language (not our translation) | by design SS-67 |
| DIST-01 | openSUSE — best-effort via rpm/dnf-like paths; not a target smoke | documented in dist-notes |
| NFR-01 | Idle RSS webview often > 80 MB on modern webkit2gtk | **D9 accepted-deviation v0.1** — does not block release tag; idle ≈216 MiB on Ubuntu smoke 2026-11-14; `docs/NFR_NOTES.md`; POST-06 wontfix-for-v0.1 |

## Open environment defects

| ID | Description | Note |
|----|------|---------|
| ENV-01 | `wails doctor` on Ubuntu 24.04 looks for `libwebkit2gtk-4.0` while 4.1 is available | Build via `-tags webkit2_41` in `build/build.sh` |
