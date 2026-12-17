# SnippetShow

> Language: **English** · [Українська (README.md)](README.md)

**SnippetShow** is a local Linux-only desktop utility (Wails v2): an interactive CLI command wiki, man-flag browser, user snippets, and a bash script builder.

**UI language (SS-67 / D3):** Ukrainian and English. Switcher in the toolbar; choice persisted in `localStorage`. Default rule: saved choice → system/UI locale if `uk`/`en` → else `uk`.

| | |
|---|---|
| Stack | Go ≥ 1.26 (`go.mod` 1.26.0 / Wails v2.17.1) · Wails v2 · Vanilla JS (Vite) · SQLite FTS5 (`modernc.org/sqlite`) |
| DB | `~/.local/share/linux-cmd-wiki/wiki.db` (**D1** / **D11** — no path migration before public release) |
| Platforms | Debian/Ubuntu, Arch, Fedora — **Linux only** |
| License | [MIT](LICENSE) |

Canonical docs: [`docs/DECISIONS.md`](docs/DECISIONS.md) (D1–D13) · [`docs/LIVING_SPEC.md`](docs/LIVING_SPEC.md) · [`docs/ROADMAP_FIXES.md`](docs/ROADMAP_FIXES.md) · [`docs/TODO_FIXME.md`](docs/TODO_FIXME.md) · [`docs/NFR_NOTES.md`](docs/NFR_NOTES.md).

## Features (state of `main`)

- Modes **Installed** / **Favorites** / **Packages** + **“No man”** filter; alphabet and **Section** — custom dark toolbar-select (WebKitGTK).
- **Names-first** index: fast PATH name list; Section/PM metadata enrich in the background (also on warm bootstrap when categories are empty).
- **Man-gate (D13):** man is parsed and stored only for **Favorites**; “Favorite” / “Favorited” in the navigator; unfavoriting purges `man_commands`.
- Navigator is **name-first** (Favorite + Name); lead description in the wiki for Favorites.
- Wiki: man table, Raw Man, install hint for packages, always a **“Base command”** row, CRUD “My commands”, Copy / Run / + Script.
- **Script Builder:** reorder (↑↓ / DnD), bash editor, Copy / Run / Export `.sh` (+x) / Save to DB.
- JSON backup (`version: 1`) — only `user_snippets` + `custom_scripts` (merge, idempotent re-import).
- Safety confirm before Run for `rm -rf` / `dd` / `mkfs` / `sudo` (and path/`env` wrappers).

System content (man pages, whatis, PM Section names, package summaries) is **not** translated by the app.

<p align="center">
  <img src="Screenshots/Scr1.en.png" alt="SnippetShow — list and wiki" width="90%" />
</p>

## Requirements

Two dependency sets: **toolchain to build from source** and **shared libs to run an already-built ELF**. Dist details: [`build/dist-notes-ubuntu.md`](build/dist-notes-ubuntu.md), [`build/dist-notes-arch.md`](build/dist-notes-arch.md), [`build/dist-notes-fedora.md`](build/dist-notes-fedora.md) (Ukrainian install notes; package/command names are the same).

### Build dependencies

Need: **Go ≥ 1.26**, **Node.js + npm** (CI: Node 20), **gcc**, **pkg-config**, **GTK3** + **webkit2gtk 4.1** (headers/`-dev`), **Wails CLI v2**.

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@latest
export PATH="$PATH:$(go env GOPATH)/bin"
wails doctor
```

On Ubuntu 24.04+ / Fedora 40+ / modern Arch, builds use tag `webkit2_41` via `./build/build.sh`. If `wails doctor` complains about missing webkit 4.0 while 4.1 is present — ignore (**ENV-01**).

**Debian / Ubuntu**

```bash
sudo apt update
sudo apt install build-essential pkg-config libgtk-3-dev libwebkit2gtk-4.1-dev \
  nodejs npm
sudo apt install golang-1.26-go
export PATH="/usr/lib/go-1.26/bin:$PATH"
```

**Arch / Manjaro / EndeavourOS**

```bash
sudo pacman -S base-devel go npm gtk3 webkit2gtk-4.1
```

**Fedora**

```bash
sudo dnf install golang npm gcc pkgconf-pkg-config \
  gtk3-devel webkit2gtk4.1-devel
```

### Runtime dependencies

To **run** `build/bin/SnippetShow`, GTK3 + webkit2gtk runtime libs are enough (no full `-dev` toolchain). Optional: clipboard (`wl-clipboard` / `xclip`) and a terminal for Run (D7).

**Debian / Ubuntu**

```bash
sudo apt update
sudo apt install libgtk-3-0 libwebkit2gtk-4.1-0
```

**Arch**

```bash
sudo pacman -S gtk3 webkit2gtk-4.1
```

**Fedora**

```bash
sudo dnf install gtk3 webkit2gtk4.1
```

## Development / tests

```bash
wails doctor
wails dev
./scripts/ci-local.sh   # unit + staticcheck (required, pin 2026.2.2)
```

The project is tested in a controlled environment (venv / CI), not by eyeballing a production machine.

## Build

```bash
./build/build.sh
# → build/bin/SnippetShow
```

## Run

```bash
./build/bin/SnippetShow
```

## Dist smoke (v0.1 / D12)

```bash
./scripts/ubuntu-dist-smoke.sh
```

Ubuntu is the required checklist (**checked**). Arch/Fedora are deferred / best-effort after base readiness.

## Layout

```
internal/{app,db,scanner,manparser,index,clipboard,terminal,safety,backup,scriptbuilder,i18n}
frontend/src/{i18n,ui}/{…}.js
docs/   scripts/ci-local.sh   build/
```

## JSON backup

Toolbar **Export / Import JSON**:

- Snippets: key `(programName, title, command)`; duplicates skipped; missing program → stub (`is_installed=0`).
- Scripts: key `(name, scriptBody)`; duplicates skipped.
- Re-import is idempotent for identical records.

## Support the project

If this project is useful to you, you may support its development with a voluntary USDT donation.

Donations are optional and do not grant ownership, equity, tokens, governance rights, paid support, priority service, or any investment return.

| Network | Address |
|---|---|
| USDT ERC-20 / Ethereum | `0xfa9821efd142228d53e1418fe335bb1cd8ff3c39` |
| USDT TRC-20 / Tron | `TNnhueeGqujf6AAUhcgissoEkL7tdzmqQv` |

**Important:** make sure the network matches the address type. Send USDT ERC-20 only to the Ethereum address. Send USDT TRC-20 only to the Tron address. Transactions sent on the wrong network may be lost forever.

Thank you for supporting the project!
