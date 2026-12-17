# Living Specification — requirements → module → tests matrix

> Language: **English** · [Українська (LIVING_SPEC.md)](LIVING_SPEC.md)

Canonical compliance matrix after removing `TOR_base.md` (SS-53). The “Spec§” column keeps historical section numbers from the original spec for tracing; live decisions live in [`DECISIONS.en.md`](DECISIONS.en.md) (D1–D13). Update after every phase/module. Statuses: `planned` | `stub` | `partial` | `done`.

| Spec§ | Requirement (short) | Module | Test | Status |
|-----|------------------|--------|------|--------|
| §1 | Go ≥ 1.26 (`go.mod` 1.26.0) / Wails v2 / SQLite modernc / ELF + webkit2gtk; staticcheck gate (SS-28); no build artifacts in git (SS-35) | `main.go`, `wails.json`, `go.mod`, `build/build.sh`, `.gitignore` | `scripts/ci-local.sh` (required staticcheck) | done |
| §1 | Platforms Debian/Ubuntu, Arch, Fedora (Linux only); README deps: **Build** / **Runtime** | README; `build/dist-notes-*.md`; `scripts/ubuntu-dist-smoke.sh` | Ubuntu P4-16 checked (D12); Arch/Fedora deferred | done (Ubuntu); deferred (Arch/Fedora) |
| §2.1 | System Scanner (PM + PATH + repo catalog batch upsert/FTS) | `internal/scanner`, `internal/db`, `internal/index` | `scanner_test.go`, `db_test.go`, `index_test.go` | done |
| §2.2 | Man Parser (whatis, raw, OPTIONS regex, pool 4–8 in UpdateIndex); Run argv without commas (SS-20); `[`/`test` → `/usr/bin/*` (SS-25); brace options `{a\|s\|…}` (SS-26) | `internal/manparser`, `internal/scriptbuilder`, `frontend/src/ui/wiki.js` | `braces_test.go`, `builtins_test.go`, `wiki_flag_test.mjs` | done |
| §2.3 | Incremental “Update index” names-first (SS-36b) + Section enrich after list paint (SS-40 / D13.9); warm bootstrap also queues enrich if categories empty (SS-52); man reparse favorites only | `internal/index`, `UpsertInstalledNamesBatch`, WAL `Open`, `shell.queueEnrich` / `shouldQueueBootstrapEnrich` | `index_test.go`; `db_test.go` batch; `ui_input_lag_test.mjs` keepVisible; `shell_select_test.mjs` SS-52 | done |
| §3 | SQLite schema + FTS5 path | `internal/db` | `db_test.go` | done |
| §2.3 / P1-16 | App API: ScanInstalled, UpdateIndex(+cancel), GetProgram(+parseWarning), Search | `internal/app`, `app.go` | `api_test.go` | done |
| §4.1–4.2 / P2 | Toolbar + navigator (Installed/Favorites/Packages, letter/Section filters, “No man”); scroll SS-23; select SS-27; search SS-30; man-gate D13/SS-32; explicit Favorite control (SS-34); densify (SS-36a); no brand subtitle (SS-36d); name-first without Status/Summary (SS-41); primary gold chrome (SS-42); custom dark toolbar-select (SS-45, after SS-43); menus open (SS-46); menu hit-test over nav (SS-47); warm bootstrap fills Section options (SS-52) | `frontend/src/ui/{toolbar,navigator,shell,wiki}.js`, `main.css`, `ListPrograms`, `SetFavorite` | `api_test.go`; `navigator_test.mjs`; `shell_select_test.mjs`; `ui_input_lag_test.mjs` (letter); `btn_chrome_test.mjs`; `select_chrome_test.mjs`; `index` SetFavorite tests | done |
| §4.3 / P2–P3 | Center Wiki man + Raw Man + install hint + checkbox↔draft + CRUD; lead description above man for Favorites (SS-41); snippet CTA = `btn-primary` (SS-42); always “Base command” → Script (SS-44) | `frontend/src/ui/wiki.js`, `GetProgram`, snippets API | `api_test.go`, `db_test.go`; `wiki_flag_test.mjs` (`renderDescriptionLead`, `renderManTableBody`); `btn_chrome_test.mjs` | done |
| §4.3 | Clipboard X11/Wayland (+ Wails) | `internal/clipboard`, `App.CopyText` | `clipboard_test.go` | done |
| §4.3 / §5 | Terminal Run + safety confirm (command-word + path/`env` wrappers) | `internal/terminal`, `internal/safety`, `App.RunCommand` | `terminal_test.go`, `safety_test.go`, `api_test.go` | done |
| §4.3 P3-11 / §4.4 | + Script → draft + Script Builder UI (reorder, editor blanks round-trip, export, save); Run from editor without losing edits (SS-21); input without lag via rAF highlight + incremental paint (SS-30); “Save to DB” = `btn-primary` (SS-42) | `internal/scriptbuilder`, `frontend/src/ui/{builder,shell}.js` | `scriptbuilder_test.go`, `api_test.go`; UI keep-focus + SetScriptBody before Run; `ui_input_lag_test.mjs`; `btn_chrome_test.mjs` | done |
| §3 / P4-7 | `custom_scripts` CRUD | `internal/db/scripts.go`, `SaveCustomScript` | `db_test.go`, `api_test.go` | done |
| §5 | JSON backup snippets/scripts (`version: 1`) | `internal/backup`, toolbar Export/Import | `backup_test.go`, `api_test.go` | done |
| §5 | NFR cold start / search / RSS | `docs/NFR_NOTES.md`, `internal/db/fts_bench_test.go`, `scripts/ubuntu-dist-smoke.sh` | FTS@3000 **done** (≤50 ms); Ubuntu ELF cold ≈107 ms / idle ≈216 MiB (**D9**) | partial (cold/RSS notes) |
| D1–D12 | Start + v0.1 decisions; M11 packages≠commands (SS-29) | `docs/DECISIONS.md`, `internal/db` (`packages`), `internal/app` | `db_test.go`, `api_test.go`; schema v2 | done |
| D3 / SS-67 | UI + docs uk/en: locale table, switcher, persist, Go messages, README.md + README.en.md | `frontend/src/i18n/{index,uk,en}.js`, `internal/i18n`, toolbar/shell, `App.SetUILocale` | `i18n_test.mjs`, `i18n_test.go`, `api_test.go` (SetUILocale/PhaseStatus) | done |
| D3 / SS-68 | EN README screenshot (locale en chrome) | `Screenshots/Scr1.en.png`, `README.en.md` | visual (README embed) | done |
| D3 / SS-69 | Full bilingual project docs (pairs for docs/ + dist-notes) | `docs/*.en.md`, `build/dist-notes-*.en.md`, README cross-links | docs inventory / audit | done |

Link this file from MRs after module changes.

## JS ↔ Go contract (phase 4)

| Method | Purpose |
|-------|-------------|
| `AppInfo` / `PhaseStatus` | brand / phase marker |
| `EnsureIndexed` | first-run scan if DB empty |
| `UpdateIndex` | incremental update + `index:progress` event |
| `CancelIndex` / `IndexBusy` | cancel long UpdateIndex / SyncRepoCatalog (M3) |
| `SyncRepoCatalog` | repo catalog → `packages` (“Packages” mode, D5 / SS-29) |
| `ListPrograms(ListQuery)` | installed → `programs`; all → `packages` (+ FTS); no N+1 |
| `Search` / `SearchPrograms` | FTS5 |
| `GetProgram(name, parseMan)` | details + lazy man + `parseWarning` + snippets + install command |
| `GetRawMan(name)` | raw man (installed only, D6) |
| `DetectPackageManager` / `InstallCommandFor` | install hints |
| `ListSnippets` / `CreateSnippet` / `UpdateSnippet` / `DeleteSnippet` | “My commands” CRUD |
| `CopyText` | clipboard (Wails → wl-copy/xclip/xsel) |
| `AnalyzeCommand` / `RunCommand` | safety + terminal launch (D7) |
| `AddToScript` / `RemoveFromScript` / `ScriptDraft` / `MoveScriptLine` / `RemoveScriptLine` / `ClearScriptDraft` / `SetScriptBody` / `GenerateScript` | in-memory Script Builder |
| `ExportScriptFile` / `ExportScriptDialog` / `RunScript` | export `.sh` (+x) and Run script (temp scrub M5) |
| `ListCustomScripts` / `SaveCustomScript` / `LoadCustomScript` / `DeleteCustomScript` | `custom_scripts` CRUD |
| `ExportBackup` / `ImportBackup` / `ExportBackupDialog` / `ImportBackupDialog` | JSON backup `version: 1` |
| `SetUILocale` | UI locale for Go progress/errors (SS-67) |
