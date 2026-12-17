/**
 * SS-67: locale resolve, lookup, and switch.
 */
import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  LOCALES,
  STORAGE_KEY,
  normalizeLocale,
  resolveInitialLocale,
  initLocale,
  getLocale,
  setLocale,
  t,
  L,
  fmt,
  isCancelledMessage,
  isBusyMessage,
  uk,
  en,
} from './index.js';

describe('SS-67 i18n', () => {
  beforeEach(() => {
    initLocale({ saved: null, system: null, languages: [] });
  });

  it('exposes uk and en catalogs with matching keys', () => {
    assert.deepEqual(LOCALES, ['uk', 'en']);
    const ukKeys = Object.keys(uk).sort();
    const enKeys = Object.keys(en).sort();
    assert.deepEqual(enKeys, ukKeys);
    assert.ok(ukKeys.includes('modeInstalled'));
    assert.ok(ukKeys.includes('langLabel'));
  });

  it('normalizeLocale accepts uk/en tags only', () => {
    assert.equal(normalizeLocale('uk-UA'), 'uk');
    assert.equal(normalizeLocale('en_US'), 'en');
    assert.equal(normalizeLocale('de'), null);
  });

  it('resolveInitialLocale: saved > system > uk default', () => {
    assert.equal(resolveInitialLocale({ saved: 'en', system: 'uk' }), 'en');
    assert.equal(resolveInitialLocale({ saved: null, system: 'en-GB' }), 'en');
    assert.equal(resolveInitialLocale({
      saved: null,
      system: 'de-DE',
      languages: ['fr-FR', 'en-US'],
    }), 'en');
    assert.equal(resolveInitialLocale({ saved: null, system: 'de', languages: ['fr'] }), 'uk');
  });

  it('t() and L() follow setLocale', () => {
    setLocale('uk');
    assert.equal(getLocale(), 'uk');
    assert.equal(t('modeInstalled'), 'Встановлені');
    assert.equal(L().modeFavorites, 'Обрані');
    assert.equal(t('countPrograms', { n: 3 }), '3 програм');

    setLocale('en');
    assert.equal(getLocale(), 'en');
    assert.equal(t('modeInstalled'), 'Installed');
    assert.equal(L().modeFavorites, 'Favorites');
    assert.equal(t('countPrograms', { n: 3 }), '3 programs');
    assert.equal(fmt(L().selected, { name: 'ls' }), 'Selected: ls');
  });

  it('isCancelledMessage / isBusyMessage cover uk and en', () => {
    assert.equal(isCancelledMessage('скасовано'), true);
    assert.equal(isCancelledMessage('cancelled'), true);
    assert.equal(isCancelledMessage('ok'), false);
    assert.equal(isBusyMessage('оновлення індексу вже виконується'), true);
    assert.equal(isBusyMessage('index update already in progress'), true);
  });

  it('STORAGE_KEY is stable for persistence', () => {
    assert.equal(STORAGE_KEY, 'snippetshow.uiLocale');
  });
});
