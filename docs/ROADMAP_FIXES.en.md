# Fix queue / post-MVP

> Language: **English** · [Українська (ROADMAP_FIXES.md)](ROADMAP_FIXES.md)

Canonical queue after MVP. Decisions live in [`DECISIONS.en.md`](DECISIONS.en.md) (D1–D13). Living Spec — [`LIVING_SPEC.en.md`](LIVING_SPEC.en.md). Original `TOR_base.md` removed (SS-53).

## OPEN

| ID | Topic | Note |
|----|------|---------|
| *(queue empty)* | — | next — backlog / post-v0.1; docs hygiene SS-53 |

Autopilot order: top to bottom in the OPEN table.

## DONE (hotfix)

| ID | Topic | Note |
|----|------|---------|
| FIX-H2 | Safety: path/env/command-word bypass | `/usr/bin/sudo`, `/bin/rm -rf`, `env sudo`, … → confirm |
| FIX-H1 | ParseOnUpdate + reparse on version change | `index.New` → `ParseOnUpdate: true` |
| FIX-M1 | `ParseMany` pool in index UpdateIndex | Workers 4–8; progress phase `parse` |
| FIX-H3 | Script Builder blank lines / editor fidelity | `ApplyBody` keeps blanks; strip leading shebang only |
| FIX-H4 | Catalog batch upsert / deferred FTS | chunks 500; FTS after commit; D5 unchanged |

## DONE (medium cycle)

| ID | Topic | Note |
|----|------|---------|
| FIX-M5 | `RunScript` temp scrub | immediate cleanup on error; grace + stale glob |
| FIX-M2 | `GetProgram` parse warning | `parseWarning` in `ProgramDetail` + UI toast |
| FIX-M3 | Cancel UpdateIndex / catalog | `CancelIndex` + toolbar “Cancel” |
| FIX-M4 | FTS ListPrograms without N+1 | `SearchHit` carries programs columns |
| FIX-L1 | Wiki uncheck → remove from draft | `RemoveFromScript` / `RemoveCommand` |

## DONE (decisions / dist smoke / NFR / bugfix)

| ID | Topic | Note |
|----|------|---------|
| DEC-D9 | NFR-01 accepted-deviation for v0.1 | does not block release tag |
| DEC-D10 | M11 = model split | **done** → FIX-M11-split |
| FIX-M11-split | `packages` ≠ `programs` (commands) | schema v2; mode all → packages; SS-29 |
| DEC-D11 | POST-01 not before public release | D1 path stable |
| DEC-D12 | Dist smoke Ubuntu-first | Arch/Fedora deferred / best-effort |
| FIX-M9-Ubuntu | Dist smoke Ubuntu + checked `build/dist-notes-ubuntu.md` | `scripts/ubuntu-dist-smoke.sh`; NFR facts 2026-11-14 |
| FIX-FTS-3k | Bench/gate FTS @ ~3000 programs ≤ 50 ms | `TestFTSLatencyAt3000` + `BenchmarkSearchAt3000`; avg ≪ 50 ms; `ci-local.sh` |
| FIX-SS-20 | Run argv: stray comma from man syntax | `NormalizeFlagList`; Wiki `commandFromFlag` |
| FIX-SS-21 | Run from BASH editor (lost edits / usage-only) | keep-focus on actions; sync SetScriptBody before Run |
| FIX-M10 | Vite 6.4.6; `npm audit` 0 vulns (was high on 5.4.x) | SS-22; `frontend/package.json` + lock |
| FIX-SS-23 | Navigator scroll: list vanished via stale closure | `host._navState` + `navigator_test.mjs` |
| FIX-SS-27 | UI lag on program select (~2 s) | no `reloadList` in select; parse only if !manParsed |
| FIX-SS-25 | Run `[ --help`: bash builtin → `/usr/bin/[` | `ResolveBuiltinShadows` + Wiki `shellSafeProgram` |
| FIX-SS-26 | Man brace options (`-ao{a\|s\|t\|u}`) | expand in manparser + Wiki; desc “(variant: …)” |
| FIX-L4 | `staticcheck` required in CI / ci-local | SS-28; pin `2026.2.2`; fail if missing |
| FIX-SS-30 | Slow input in search / BASH editor (focus, lag) | incremental toolbar+builder; soft `reloadList`; rAF highlight |
| DEC-D13 | Favorites + man-gate + Section + “No man” | **D13.1–D13.11** approved (2026-11-14); raw Section; category bulk in background; “No man” filter |
| FIX-SS-31 | Favorites / man-gate model (decision) | **done** (docs D13.1–D13.11) |
| FIX-SS-32 | Favorites / man-gate implementation | schema v3; names-only scan; SetFavorite+purge; Section enrich; UI |
| FIX-SS-34 | Explicit “Favorite” in navigator (not ★ only) | labeled checkbox + “Favorite” col; `shouldShowFavoriteControl` |
| FIX-SS-35 | Build artifacts not in git | untrack wailsjs + md5; ignore AppImage/coverage/.wails |
| FIX-SS-36a | Toolbar densify (≤2 rows) | dual-row CSS areas; compact alphabet; thin progress |
| FIX-SS-36d | No subtitle; letter = select | brand name only; letter dropdown replaces A–Z strip |
| FIX-SS-36b | UpdateIndex names-first | names batch + background EnrichMetadata (D13.9) |
| FIX-SS-40 | List paint before enrich; toolbar composition | WAL/readers; queueEnrich after reloadList; segmented modes |
| FIX-SS-41 | Nav columns: drop Status/Summary; wiki lead desc | name-first list; Favorites description above man |
| FIX-SS-42 | Unify button primary chrome (variant B) | one `btn-primary` gold; kill `btn-accent`; `.toolbar .btn.btn-primary` wins |
| FIX-SS-43 | Dark chrome for Section / letter selects | `color-scheme: dark`; appearance:none; match search/btn tokens |
| FIX-SS-44 | Base-command row for Script Builder (R1) | always bare `cmd` row above man flags; empty-flags no longer blocks + Script |
| FIX-SS-45 | Custom dark toolbar selects (WebKitGTK) | replace native Section/letter `<select>` with button+listbox |
| FIX-SS-46 | Toolbar custom selects do not open | `.toolbar` overflow:visible (was clipping menus); pointerdown toggle |
| FIX-SS-47 | Letter/Section menu click-through | `.toolbar` z-index:30 (stack above `.app-body`); option pointerdown + eatNextClick |
| FIX-SS-52 | Bootstrap enrich when categories empty | warm names-only DB: queue EnrichMetadata not only on `added > 0` |
| FIX-SS-53 | Docs refresh + branch hygiene | remove `TOR_base.md`; rewrite README; prune stale remote branches; keep D1–D13 |
| FIX-SS-67 | Bilingual UI + docs (uk/en) | locale tables; switcher+persist; Go `internal/i18n`; README.md + README.en.md; closes POST-03 |
| FIX-SS-68 | English README screenshot | `Screenshots/Scr1.en.png` + README.en.md img (mirrors UA Scr1 pattern) |
| FIX-SS-69 | Full bilingual project documentation | `docs/*.en.md` + `build/dist-notes-*.en.md`; README.en links to EN pairs |

## Backlog (after v0.1 / deferred)

| ID | Topic | Note |
|----|------|---------|
| FIX-M9-Arch | Dist smoke Arch | **D12** — after base system readiness |
| FIX-M9-Fedora | Dist smoke Fedora | **D12** — after base system readiness |
| POST-01 | Migrate DB path from `linux-cmd-wiki` to SnippetShow brand | **D11** — not before public release |
| POST-02 | Optional Svelte UI | Only if Vanilla grows too large (D2) |
| POST-03 | EN i18n dictionary | **done** → FIX-SS-67 |
| POST-04 | openSUSE first-class PM adapter | Currently best-effort (DIST-01) |
| POST-05 | GUI CI smoke with webkit | Core tests without GUI stay required; Ubuntu desktop smoke — separate |
| POST-06 | Idle RSS ≤ 80 MB on webkit2gtk | **D9** — wontfix-for-v0.1; see `docs/NFR_NOTES.md` |
| POST-07 | Richer bash highlight / editor | UI-04 — no heavy lib in MVP |
| FIX-L5 | Confirm GitHub Actions Checks on `main` | ops (workflow currently startup_failure repo-wide) |
