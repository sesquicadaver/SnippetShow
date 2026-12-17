/**
 * UI i18n for SnippetShow (SS-67 / D3).
 *
 * Default locale rule (documented in DECISIONS D3):
 *   1) saved choice in localStorage (`snippetshow.uiLocale`)
 *   2) else system/UI locale if it starts with `uk` or `en`
 *   3) else `uk` (product audience)
 */
import uk from './uk.js';
import en from './en.js';

export const LOCALES = ['uk', 'en'];
export const STORAGE_KEY = 'snippetshow.uiLocale';

const catalogs = { uk, en };

/** @type {string} */
let current = 'uk';

/** @type {Set<(locale: string) => void>} */
const listeners = new Set();

/**
 * Normalize a locale tag to a supported catalog code.
 * @param {string|null|undefined} raw
 * @returns {'uk'|'en'|null}
 */
export function normalizeLocale(raw) {
  const s = String(raw ?? '').trim().toLowerCase().replace(/_/g, '-');
  if (!s) return null;
  if (s === 'uk' || s.startsWith('uk-')) return 'uk';
  if (s === 'en' || s.startsWith('en-')) return 'en';
  return null;
}

/**
 * Resolve initial UI locale without mutating storage.
 * @param {{
 *   saved?: string|null,
 *   system?: string|null,
 *   languages?: string[]|null,
 * }} [opts]
 * @returns {'uk'|'en'}
 */
export function resolveInitialLocale(opts = {}) {
  const fromSaved = normalizeLocale(opts.saved);
  if (fromSaved) return fromSaved;

  const fromSystem = normalizeLocale(opts.system);
  if (fromSystem) return fromSystem;

  const langs = opts.languages;
  if (Array.isArray(langs)) {
    for (const tag of langs) {
      const hit = normalizeLocale(tag);
      if (hit) return hit;
    }
  }
  return 'uk';
}

/**
 * Read persisted locale from localStorage (browser/Wails webview).
 * @returns {string|null}
 */
export function readStoredLocale() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Persist locale choice.
 * @param {string} locale
 */
export function writeStoredLocale(locale) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // ignore quota / private mode
  }
}

/**
 * Detect system locale from the environment (navigator).
 * @returns {{ system: string|null, languages: string[] }}
 */
export function detectSystemLocale() {
  if (typeof navigator === 'undefined') {
    return { system: null, languages: [] };
  }
  const languages = Array.isArray(navigator.languages)
    ? [...navigator.languages]
    : [];
  return {
    system: navigator.language || null,
    languages,
  };
}

/**
 * Bootstrap current locale (call once at app start).
 * @param {{ saved?: string|null, system?: string|null, languages?: string[]|null }} [opts]
 * @returns {'uk'|'en'}
 */
export function initLocale(opts) {
  const detected = opts || (() => {
    const sys = detectSystemLocale();
    return { saved: readStoredLocale(), system: sys.system, languages: sys.languages };
  })();
  current = resolveInitialLocale(detected);
  applyDocumentLang(current);
  return current;
}

/**
 * @returns {'uk'|'en'}
 */
export function getLocale() {
  return /** @type {'uk'|'en'} */ (current);
}

/**
 * Live catalog for the active locale.
 * @returns {typeof uk}
 */
export function L() {
  return catalogs[current] || catalogs.uk;
}

/**
 * Format `{name}` placeholders in a template.
 * @param {string} template
 * @param {Record<string, unknown>} [vars]
 * @returns {string}
 */
export function fmt(template, vars = {}) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

/**
 * Look up a chrome string by key (falls back to uk, then the key).
 * @param {string} key
 * @param {Record<string, unknown>} [vars]
 * @returns {string}
 */
export function t(key, vars) {
  const dict = L();
  let raw = dict[key];
  if (raw == null && catalogs.uk[key] != null) raw = catalogs.uk[key];
  if (raw == null) raw = key;
  return vars ? fmt(raw, vars) : String(raw);
}

/**
 * Switch UI locale, persist, notify listeners.
 * @param {string} code
 * @returns {'uk'|'en'}
 */
export function setLocale(code) {
  const next = normalizeLocale(code) || 'uk';
  if (next === current) {
    writeStoredLocale(next);
    return current;
  }
  current = next;
  writeStoredLocale(next);
  applyDocumentLang(next);
  listeners.forEach((cb) => {
    try {
      cb(next);
    } catch (err) {
      console.error(err);
    }
  });
  return current;
}

/**
 * @param {(locale: string) => void} cb
 * @returns {() => void}
 */
export function onLocaleChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * @param {string} locale
 */
export function applyDocumentLang(locale) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale === 'en' ? 'en' : 'uk';
}

/**
 * True when an error/status message means "cancelled" (uk or en).
 * @param {string} msg
 * @returns {boolean}
 */
export function isCancelledMessage(msg) {
  return /скасов|cancel/i.test(String(msg ?? ''));
}

/**
 * True when a message means "index already running" (uk or en).
 * @param {string} msg
 * @returns {boolean}
 */
export function isBusyMessage(msg) {
  return /вже виконується|already (running|in progress)/i.test(String(msg ?? ''));
}

export { uk, en };
export default { t, L, fmt, getLocale, setLocale, initLocale, resolveInitialLocale };
