import './styles/main.css';
import { initLocale, L, getLocale } from './i18n/index.js';
import { renderShell } from './ui/shell.js';
import { AppAPI, hasWails } from './ui/api.js';

initLocale();

const root = document.querySelector('#app');
root.textContent = L().loading;

function fallbackInfo() {
  return {
    name: L().brand,
    subtitle: L().subtitle,
    phase: '4',
    uiLocale: getLocale(),
    frontend: 'vanilla-js',
    dbPath: '~/.local/share/linux-cmd-wiki/wiki.db',
  };
}

async function syncBackendLocale() {
  if (!hasWails() || typeof AppAPI.SetUILocale !== 'function') return;
  try {
    await AppAPI.SetUILocale(getLocale());
  } catch (err) {
    console.error(err);
  }
}

async function boot() {
  await syncBackendLocale();
  if (!hasWails()) {
    renderShell(root, fallbackInfo(), L().phaseHint);
    return;
  }
  try {
    const [info, status] = await Promise.all([AppAPI.AppInfo(), AppAPI.PhaseStatus()]);
    renderShell(root, info, status);
  } catch (err) {
    console.error(err);
    renderShell(root, fallbackInfo(), L().phaseHint);
  }
}

boot();
