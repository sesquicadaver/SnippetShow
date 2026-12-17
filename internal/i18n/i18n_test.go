package i18n

import "testing"

func TestNormalize(t *testing.T) {
	cases := map[string]string{
		"uk": "uk", "UK": "uk", "uk-UA": "uk", "uk_UA": "uk",
		"en": "en", "en-US": "en", "en_GB": "en",
		"de": "", "fr-FR": "", "": "",
	}
	for in, want := range cases {
		if got := Normalize(in); got != want {
			t.Fatalf("Normalize(%q)=%q want %q", in, got, want)
		}
	}
}

func TestSetLocaleAndT(t *testing.T) {
	prev := Locale()
	t.Cleanup(func() { SetLocale(prev) })

	if SetLocale("en-US") != EN {
		t.Fatal("expected en")
	}
	if got := T("cancelled"); got != "cancelled" {
		t.Fatalf("en cancelled: %q", got)
	}
	if got := T("index.updated", 3); got != "Updated 3 packages" {
		t.Fatalf("en index.updated: %q", got)
	}

	SetLocale("uk")
	if got := T("cancelled"); got != "скасовано" {
		t.Fatalf("uk cancelled: %q", got)
	}
	if got := T("index.updated", 3); got != "Оновлено 3 пакетів" {
		t.Fatalf("uk index.updated: %q", got)
	}
}

func TestFallbackUnknownKey(t *testing.T) {
	prev := Locale()
	t.Cleanup(func() { SetLocale(prev) })
	SetLocale("en")
	if got := T("missing.key.xyz"); got != "missing.key.xyz" {
		t.Fatalf("got %q", got)
	}
}
