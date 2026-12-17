# NFR notes (Phase 4 / historical spec §5)

> Language: **English** · [Українська (NFR_NOTES.md)](NFR_NOTES.md)

Measurements run in a controlled environment (local CI script / dist smoke / `go test`), not on the user’s production machine. Targets below are inherited from the original spec; v0.1 policy is the “Policy” column and [`DECISIONS.en.md`](DECISIONS.en.md) **D9**.

## Targets

| Metric | Target | v0.1 policy |
|---------|------|---------------|
| Cold start | ≤ 1 s | Record fact on ELF; host-dependent |
| FTS search (~3000 programs) | ≤ 50 ms | **done** — gate `TestFTSLatencyAt3000` |
| Idle RAM | ≤ 60–80 MB | **D9 / NFR-01: accepted-deviation** — does not block release tag |

## Methodology

1. **Cold start (GUI):** time from process start until RSS ≥ ~80 MiB (webview up); time to first frame is subjective and webkit-dependent. Orchestrator: `./scripts/ubuntu-dist-smoke.sh`.
2. **FTS latency @~3000:** `go test ./internal/db -run '^TestFTSLatencyAt3000$' -count=1 -v`  
   Bench: `go test ./internal/db -bench=BenchmarkSearchAt3000 -benchtime=2s`.  
   Fixture: 3000 catalog programs + man/snippet on needle `ffmpegbench` (`internal/db/fts_bench_test.go`).  
   Threshold: avg ≤ **50 ms** (override: `FTS_LATENCY_BUDGET_MS`). Included in `./scripts/ci-local.sh`.
3. **Idle RSS:** ~2 s after start — `ps -o rss= -p $(pgrep -n SnippetShow)` (KiB).

## Results (agent environment)

### Core / FTS (2026-11-14) — FIX-FTS-3k

| Metric | Result | Deviation |
|---------|-----------|------------|
| `TestFTSLatencyAt3000` | avg ≈ **94 µs**, max ≈ **116 µs** @ 3000 programs | ≪ 50 ms — **target met** |
| `BenchmarkSearchAt3000` | ≈ **90 µs/op**, ~1.7 KiB/op | — |
| Core unit suite (`./scripts/ci-local.sh`) | green (incl. FTS gate) | — |
| FTS unit on small fixtures | ≪ 50 ms | — |

### Ubuntu ELF smoke (2026-11-14) — FIX-M9-Ubuntu / D12

| Metric | Result | Note |
|---------|-----------|---------|
| Host | Ubuntu 24.04.5 LTS | webkit2gtk **2.52.6** (`webkit2_41`) |
| ELF | `build/bin/SnippetShow` ≈ 13 MiB | `./build/build.sh` |
| Cold start → RSS≥80 MiB | **≈ 107 ms** | process; first UI frame — separate, subjectively OK |
| Idle RSS (~2 s) | **≈ 216 MiB** (221 236 KiB) | **NFR-01 / D9 accepted-deviation** |
| P4-16 checklist | **all checked** | `build/dist-notes-ubuntu.md`; GUI interactive PASS |

Run artifacts: `build/smoke-artifacts/` (local, gitignored); short report in the Project store.

## NFR-01 (Idle RSS) — v0.1 decision

- **Status:** known limitation of Wails + webkit2gtk stack; **not** a gate for the v0.1 release tag (`docs/DECISIONS.md` **D9**).
- **POST-06:** wontfix-for-v0.1; further RSS reduction attempts — post-MVP only under a separate priority.
- Mention Idle RAM in README / release notes as host-dependent / often > 80 MB.

## Mitigations already in the product (do not guarantee ≤80 MB)

- Vanilla JS without a framework (D2).
- Lazy man parse (P2-14).
- Minimal bash highlight without an editor library.
- Single ELF; no background network services.

## Catalog sync latency (H4)

- `SyncRepoCatalog` writes packages in chunks of `DefaultCatalogChunkSize` (500) in a transaction.
- FTS updates only after chunk commit (not on every mid-write `Upsert`).
- `cache_empty` (D5) behavior unchanged.
- On very large apt caches (tens of thousands of names) the operation may still take seconds–tens of seconds; UI shows `index:progress` phase `catalog` until `done`. Cancel — `CancelIndex` / “Cancel” button (M3).

## Dist smoke (D12)

- v0.1: required Ubuntu checklist — **done** (`build/dist-notes-ubuntu.md`, `scripts/ubuntu-dist-smoke.sh`).
- Arch/Fedora — deferred / best-effort after base system readiness; do not block the tag.
