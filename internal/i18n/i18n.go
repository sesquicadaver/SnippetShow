// Package i18n provides uk/en catalogs for Go user-facing messages (SS-67 / D3).
package i18n

import (
	"fmt"
	"strings"
	"sync"
)

// Supported locale codes.
const (
	UK = "uk"
	EN = "en"
)

var (
	mu      sync.RWMutex
	current = UK
)

// Normalize returns uk|en or empty if unsupported.
func Normalize(raw string) string {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = strings.ReplaceAll(s, "_", "-")
	if s == "" {
		return ""
	}
	if s == UK || strings.HasPrefix(s, "uk-") {
		return UK
	}
	if s == EN || strings.HasPrefix(s, "en-") {
		return EN
	}
	return ""
}

// SetLocale switches the active locale (default uk).
func SetLocale(raw string) string {
	next := Normalize(raw)
	if next == "" {
		next = UK
	}
	mu.Lock()
	current = next
	mu.Unlock()
	return next
}

// Locale returns the active locale code.
func Locale() string {
	mu.RLock()
	defer mu.RUnlock()
	return current
}

// T looks up a message key and formats with fmt.Sprintf args.
func T(key string, args ...any) string {
	mu.RLock()
	loc := current
	mu.RUnlock()
	tpl := lookup(loc, key)
	if len(args) == 0 {
		return tpl
	}
	return fmt.Sprintf(tpl, args...)
}

func lookup(loc, key string) string {
	if m, ok := catalogs[loc]; ok {
		if s, ok := m[key]; ok {
			return s
		}
	}
	if s, ok := catalogs[UK][key]; ok {
		return s
	}
	return key
}

var catalogs = map[string]map[string]string{
	UK: {
		"phase.status":            "Фаза 4: Script Builder, JSON backup, збірка Ubuntu/Arch/Fedora",
		"scan.installed":          "Сканування встановлених програм",
		"index.updated":           "Оновлено %d пакетів",
		"index.busy":              "оновлення індексу вже виконується",
		"cancelled":               "скасовано",
		"cancelled.title":         "Скасовано",
		"parse.man":               "Парсинг man",
		"parse.man.name":          "Парсинг man: %s",
		"enrich.meta":             "Збагачення метаданих (Section / man)",
		"enrich.done":             "Метадані оновлено",
		"catalog.reading":         "Читання каталогу репозиторію",
		"catalog.added":           "Каталог: додано %d пакетів",
		"cache.empty.apt":         "Кеш пакетів порожній. Оновіть: sudo apt update",
		"cache.empty.pacman":      "Кеш пакетів порожній. Оновіть: sudo pacman -Sy",
		"cache.empty.dnf":         "Кеш пакетів порожній. Оновіть: sudo dnf makecache",
		"cache.empty.unknown":     "Кеш пакетів порожній або пакетний менеджер невідомий.",
		"man.unavailable":         "man недоступний для невстановленої програми %q (D6)",
		"man.favorites_only":      "man лише для обраних програм (D13)",
		"pm.unknown":              "невідомий пакетний менеджер",
		"cmd.empty":               "порожня команда",
		"path.empty":              "шлях файлу порожній",
		"script.name_body":        "назва і тіло скрипту обовʼязкові",
		"script.not_found":        "скрипт #%d не знайдено",
		"snippet.not_found":       "сніпет #%d не знайдено",
		"snippet.title_cmd":       "назва і команда обовʼязкові",
		"copy.empty":              "немає тексту для копіювання",
		"copy.ok":                 "Скопійовано",
		"clipboard.unavailable":   "жоден бекенд недоступний (wl-copy / xclip / xsel)",
		"favorite.installed_only": "обрані лише для встановлених PATH-команд (D13.6)",
		"brace.variant":           "(варіант: %s)",
		"brace.variant_only":      "(варіант: %s)",
		"man.missing_page":        "Man-сторінка відсутня або не розпарсена",
		"man.no_flags":            "man без прапорців для %q",
	},
	EN: {
		"phase.status":            "Phase 4: Script Builder, JSON backup, Ubuntu/Arch/Fedora builds",
		"scan.installed":          "Scanning installed programs",
		"index.updated":           "Updated %d packages",
		"index.busy":              "index update already in progress",
		"cancelled":               "cancelled",
		"cancelled.title":         "Cancelled",
		"parse.man":               "Parsing man",
		"parse.man.name":          "Parsing man: %s",
		"enrich.meta":             "Enriching metadata (Section / man)",
		"enrich.done":             "Metadata updated",
		"catalog.reading":         "Reading repository catalog",
		"catalog.added":           "Catalog: added %d packages",
		"cache.empty.apt":         "Package cache is empty. Refresh: sudo apt update",
		"cache.empty.pacman":      "Package cache is empty. Refresh: sudo pacman -Sy",
		"cache.empty.dnf":         "Package cache is empty. Refresh: sudo dnf makecache",
		"cache.empty.unknown":     "Package cache is empty or package manager is unknown.",
		"man.unavailable":         "man unavailable for uninstalled program %q (D6)",
		"man.favorites_only":      "man only for favorite programs (D13)",
		"pm.unknown":              "unknown package manager",
		"cmd.empty":               "empty command",
		"path.empty":              "file path is empty",
		"script.name_body":        "script name and body are required",
		"script.not_found":        "script #%d not found",
		"snippet.not_found":       "snippet #%d not found",
		"snippet.title_cmd":       "title and command are required",
		"copy.empty":              "no text to copy",
		"copy.ok":                 "Copied",
		"clipboard.unavailable":   "no backend available (wl-copy / xclip / xsel)",
		"favorite.installed_only": "favorites only for installed PATH commands (D13.6)",
		"brace.variant":           "(variant: %s)",
		"brace.variant_only":      "(variant: %s)",
		"man.missing_page":        "Man page missing or not parsed",
		"man.no_flags":            "man has no flags for %q",
	},
}
