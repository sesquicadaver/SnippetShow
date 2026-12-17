import { AppAPI, hasWails, onIndexProgress } from './api.js';
import { renderToolbar, resetToolbarMount } from './toolbar.js';
import { renderNavigator } from './navigator.js';
import { renderWiki } from './wiki.js';
import { renderBuilder } from './builder.js';
import {
  L,
  getLocale,
  setLocale,
  onLocaleChange,
  isCancelledMessage,
  isBusyMessage,
} from '../i18n/index.js';

/** SS-30: debounce FTS while typing; keep above one frame of keystroke burst. */
export const SEARCH_DEBOUNCE_MS = 280;

/**
 * SS-30 / SS-40: blank the navigator only when there is nothing useful to keep on screen.
 * Soft-refresh keeps the previous list visible during search refetch.
 * After a names-pass, callers pass keepVisible so ListPrograms cannot trap the UI
 * on «Завантаження списку…» while enrich holds the DB writer.
 * @param {number} programCount
 * @param {{keepVisible?: boolean}} [opts]
 * @returns {boolean}
 */
export function shouldShowListLoading(programCount, opts = {}) {
  if (opts.keepVisible) return false;
  return !(programCount > 0);
}

/**
 * SS-52: after names-first EnsureIndexed, queue Section enrich not only when rows
 * were just added — warm DBs with blank programs.category also need EnrichMetadata
 * so the Section filter can leave the static «Усі секції» option.
 * @param {number} added
 * @param {string[]|null|undefined} categories
 * @param {number} [programCount]
 * @returns {boolean}
 */
export function shouldQueueBootstrapEnrich(added, categories, programCount = 0) {
  if (added > 0) return true;
  if (programCount > 0 && !(categories?.length > 0)) return true;
  return false;
}

/**
 * Phase 4 Wiki shell: toolbar + navigator + center + Script Builder + backup.
 * @param {HTMLElement} root
 * @param {{ name?: string, subtitle?: string, phase?: string }} info
 * @param {string} status
 */
export function renderShell(root, info, status) {
  const dict = L();
  root.innerHTML = `
    <div class="app-frame">
      <header class="app-toolbar" id="toolbar"></header>
      <div class="app-body">
        <aside class="app-nav" id="navigator" aria-label="${esc(dict.ariaNav)}"></aside>
        <main class="app-wiki" id="wiki" aria-label="${esc(dict.ariaWiki)}"></main>
        <aside class="app-builder" id="builder" aria-label="${esc(dict.ariaBuilder)}"></aside>
      </div>
    </div>
  `;

  const app = new WikiApp(root, info, status);
  app.mount();
}

class WikiApp {
  /**
   * @param {HTMLElement} root
   * @param {object} info
   * @param {string} statusHint
   */
  constructor(root, info, statusHint) {
    this.root = root;
    this.info = info;
    this.toolbarEl = root.querySelector('#toolbar');
    this.navEl = root.querySelector('#navigator');
    this.wikiEl = root.querySelector('#wiki');
    this.builderEl = root.querySelector('#builder');

    this.mode = 'installed';
    this.letter = 'all';
    this.query = '';
    this.category = '';
    this.categories = [];
    this.noMan = false;
    this.programs = [];
    this.selected = null;
    this.detail = null;
    this.listLoading = false;
    this.detailLoading = false;
    this.busy = false;
    this.status = statusHint || L().statusIdle;
    this.progress = null;
    this.flagFilter = '';
    this.rawOpen = false;
    this.rawText = '';
    this.rawLoading = false;
    this.toast = '';
    this._toastTimer = null;
    this.confirm = null;
    this.snippetForm = { open: false, id: 0, title: '', command: '', tags: '', error: '' };
    this.draft = { lines: [], count: 0, body: '' };
    this.editorBody = null;
    this.builderOpen = true;
    this.savedScripts = [];
    this.savedScriptId = 0;
    this._searchTimer = null;
    this._enrichReloadTimer = null;
    this._enrichRunning = false;
    this._unsubProgress = null;
    this._reqList = 0;
    this._reqDetail = 0;
    this._editorTimer = null;
  }

  mount() {
    this._unsubProgress = onIndexProgress((p) => {
      this.progress = p || null;
      if (p?.message) this.status = p.message;
      this.paintToolbar();
    });
    this._unsubLocale = onLocaleChange((locale) => this.applyLocale(locale));
    this.paintAll();
    this.refreshDraft();
    this.refreshSavedScripts();
    this.bootstrap();
  }

  /**
   * Remount chrome after locale switch so no mixed-language labels remain (SS-67).
   * @param {string} locale
   */
  async applyLocale(locale) {
    resetToolbarMount(this.toolbarEl);
    if (this.navEl) {
      delete this.navEl.dataset.ready;
      this.navEl.innerHTML = '';
    }
    if (this.builderEl) {
      delete this.builderEl.dataset.ready;
      this.builderEl._builderOpenMounted = false;
      this.builderEl.innerHTML = '';
    }
    const dict = L();
    this.navEl?.setAttribute('aria-label', dict.ariaNav);
    this.wikiEl?.setAttribute('aria-label', dict.ariaWiki);
    this.builderEl?.setAttribute('aria-label', dict.ariaBuilder);
    if (this.status === 'Wails API недоступний (перегляд без бекенду)'
      || this.status === dict.wailsUnavailable
      || /Wails API/i.test(this.status || '')) {
      this.status = dict.wailsUnavailable;
    } else if (!this.busy && !this.progress) {
      this.status = dict.statusIdle;
    }
    if (hasWails()) {
      try {
        await AppAPI.SetUILocale(locale || getLocale());
        const phase = await AppAPI.PhaseStatus();
        if (phase) this.status = phase;
      } catch (err) {
        console.error(err);
      }
    }
    this.paintAll();
  }

  async bootstrap() {
    if (!hasWails()) {
      this.status = L().wailsUnavailable;
      this.paintToolbar();
      return;
    }
    // Soft paint: never set toolbar busy during EnsureIndexed (SS-36b / SS-40).
    this.listLoading = shouldShowListLoading(this.programs?.length || 0);
    this.status = L().statusLoadingList;
    this.paintToolbar();
    this.paintNavigator();
    let added = 0;
    try {
      const res = await AppAPI.EnsureIndexed();
      added = res?.added || 0;
    } catch (err) {
      console.error(err);
      this.status = `${L().statusError}: ${err?.message || err}`;
    }
    // Names are in DB — paint list before Section enrich (SS-40).
    await this.reloadList({ keepVisible: added > 0 });
    // reloadList awaits refreshCategories; warm names-only index → queue enrich (SS-52).
    if (shouldQueueBootstrapEnrich(added, this.categories, this.programs?.length || 0)) {
      this.queueEnrich();
    }
  }

  paintAll() {
    this.paintToolbar();
    this.paintNavigator();
    this.paintWiki();
    this.paintBuilder();
  }

  paintToolbar() {
    renderToolbar(this.toolbarEl, {
      mode: this.mode,
      letter: this.letter,
      query: this.query,
      category: this.category,
      categories: this.categories,
      noMan: this.noMan,
      busy: this.busy,
      status: this.status,
      progress: this.progress,
      locale: getLocale(),
      onMode: (mode) => {
        this.mode = mode;
        this.reloadList();
      },
      onLetter: (letter) => {
        this.letter = letter;
        this.reloadList();
      },
      onQuery: (query) => {
        // SS-30: never remount toolbar on keystrokes — search input already shows
        // the typed value; paintToolbar would destroy focus.
        this.query = query;
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.reloadList(), SEARCH_DEBOUNCE_MS);
      },
      onCategory: (category) => {
        this.category = category || '';
        this.reloadList();
      },
      onNoMan: (on) => {
        this.noMan = !!on;
        this.reloadList();
      },
      onLocale: (locale) => {
        setLocale(locale);
      },
      onUpdate: () => this.runUpdate(),
      onCancel: () => this.cancelIndex(),
      onSyncCatalog: () => this.runCatalog(),
      onExportBackup: () => this.exportBackup(),
      onImportBackup: () => this.importBackup(),
    });
  }

  paintNavigator() {
    renderNavigator(this.navEl, {
      programs: this.programs,
      selected: this.selected,
      mode: this.mode,
      loading: this.listLoading,
      onSelect: (name) => this.selectProgram(name),
      onFavorite: (name, on) => this.setFavorite(name, on),
    });
  }

  paintWiki() {
    renderWiki(this.wikiEl, {
      detail: this.detail,
      loading: this.detailLoading,
      flagFilter: this.flagFilter,
      rawOpen: this.rawOpen,
      rawText: this.rawText,
      rawLoading: this.rawLoading,
      toast: this.toast,
      confirm: this.confirm,
      snippetForm: this.snippetForm,
      onFlagFilter: (q) => {
        this.flagFilter = q;
        this.paintWiki();
      },
      onOpenRaw: () => this.openRaw(),
      onCloseRaw: () => {
        this.rawOpen = false;
        this.paintWiki();
      },
      draftLines: this.draft?.lines || [],
      onCopy: (cmd) => this.copyText(cmd),
      onRun: (cmd) => this.runCommand(cmd, false),
      onAddScript: (cmd) => this.addToScript(cmd),
      onRemoveScript: (cmd) => this.removeFromScript(cmd),
      onSnippetAdd: () => {
        this.snippetForm = { open: true, id: 0, title: '', command: '', tags: '', error: '' };
        this.paintWiki();
      },
      onSnippetCancel: () => {
        this.snippetForm = { open: false, id: 0, title: '', command: '', tags: '', error: '' };
        this.paintWiki();
      },
      onSnippetEdit: (id) => this.openSnippetEdit(id),
      onSnippetDelete: (id) => this.deleteSnippet(id),
      onSnippetSave: (fields) => this.saveSnippet(fields),
      onConfirmRun: () => {
        const cmd = this.confirm?.command || '';
        const kind = this.confirm?.kind || 'command';
        this.confirm = null;
        if (kind === 'script') {
          this.runScript(cmd, true);
        } else {
          this.runCommand(cmd, true);
        }
      },
      onConfirmCancel: () => {
        this.confirm = null;
        this.paintWiki();
      },
      onFavorite: (name, on) => this.setFavorite(name, on),
    });
  }

  paintBuilder() {
    renderBuilder(this.builderEl, {
      draft: this.draft,
      editorBody: this.editorBody != null ? this.editorBody : this.draft.body,
      builderOpen: this.builderOpen,
      savedScripts: this.savedScripts,
      onToggle: () => {
        this.builderOpen = !this.builderOpen;
        this.root.querySelector('.app-body')?.classList.toggle('builder-collapsed', !this.builderOpen);
        this.paintBuilder();
      },
      onEditorInput: (body) => {
        this.editorBody = body;
      },
      onEditorCommit: (body) => this.commitEditor(body),
      onMove: (index, dir) => this.moveLine(index, dir),
      onRemove: (index) => this.removeLine(index),
      onReorder: (from, to) => this.reorderLines(from, to),
      onCopy: (body) => this.copyText(body || this.draft.body),
      onRun: (body) => this.runScript(body, false),
      onExport: (body) => this.exportScript(body),
      onSave: (body) => this.saveScript(body),
      onClear: () => this.clearDraft(),
      onLoad: (id) => this.loadSavedScript(id),
      onDeleteSaved: (id) => this.deleteSavedScript(id),
    });
  }

  listQuery() {
    return {
      mode: this.mode,
      letter: this.letter,
      query: this.query,
      category: this.category,
      noMan: this.noMan,
    };
  }

  async refreshCategories() {
    if (!hasWails() || this.mode === 'all') return;
    try {
      this.categories = await AppAPI.ListCategories() || [];
      this.paintToolbar();
    } catch {
      // ignore
    }
  }

  async setFavorite(name, on) {
    if (!name || !hasWails()) return;
    try {
      await AppAPI.SetFavorite(name, !!on);
      this.status = on ? L().favoriteAdd : L().favoriteRemove;
      await this.reloadList();
      if (this.selected === name) {
        await this.selectProgram(name);
      } else {
        this.paintNavigator();
      }
      this.paintToolbar();
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  /**
   * @param {{keepVisible?: boolean}} [opts]
   */
  async reloadList(opts = {}) {
    if (!hasWails()) return;
    const req = ++this._reqList;
    // SS-30 / SS-40: soft-refresh — keep previous rows (or skip overlay after names-pass).
    this.listLoading = shouldShowListLoading(this.programs?.length || 0, opts);
    if (this.listLoading) this.paintNavigator();
    try {
      const rows = await AppAPI.ListPrograms(this.listQuery());
      if (req !== this._reqList) return;
      this.programs = Array.isArray(rows) ? rows : [];
      this.status = fmt(L().countPrograms, { n: this.programs.length });
    } catch (err) {
      console.error(err);
      if (req !== this._reqList) return;
      this.programs = [];
      this.status = `${L().statusError}: ${err?.message || err}`;
    }
    this.listLoading = false;
    this.paintToolbar();
    this.paintNavigator();
    await this.refreshCategories();
  }

  /**
   * SS-40: Section enrich only after names are painted — never race ListPrograms.
   */
  queueEnrich() {
    if (!hasWails() || this._enrichRunning || this.busy) return;
    this._enrichRunning = true;
    const run = async () => {
      this.status = L().statusEnriching || 'Збагачення метаданих…';
      this.paintToolbar();
      try {
        await AppAPI.EnrichMetadata();
      } catch (err) {
        console.error(err);
        const msg = err?.message || String(err);
        if (!isBusyMessage(msg) && !isCancelledMessage(msg)) {
          this.status = `${L().statusError}: ${msg}`;
          this.paintToolbar();
        }
      }
      this._enrichRunning = false;
      this.progress = null;
      await this.reloadList({ keepVisible: true });
    };
    // Defer so the current call stack can finish painting first.
    clearTimeout(this._enrichReloadTimer);
    this._enrichReloadTimer = setTimeout(run, 0);
  }

  async selectProgram(name) {
    this.selected = name;
    this.flagFilter = '';
    this.rawOpen = false;
    this.rawText = '';
    this.snippetForm = { open: false, id: 0, title: '', command: '', tags: '', error: '' };
    this.confirm = null;
    this.detailLoading = true;
    // Selection paint only — never toggle listLoading / reloadList here (SS-27).
    this.paintNavigator();
    this.paintWiki();
    const req = ++this._reqDetail;
    const row = (this.programs || []).find((p) => p.name === name);
    try {
      if (programNeedsManParse(row)) {
        // Instant shell (metadata / empty flags), then parse in background.
        const quick = await AppAPI.GetProgram(name, false);
        if (req !== this._reqDetail) return;
        this.detail = quick;
        this.detailLoading = false;
        this.status = L().statusParsing;
        this.paintToolbar();
        this.paintWiki();
        const detail = await AppAPI.GetProgram(name, true);
        if (req !== this._reqDetail) return;
        this.commitProgramDetail(detail, name);
        return;
      }
      const detail = await AppAPI.GetProgram(name, false);
      if (req !== this._reqDetail) return;
      this.commitProgramDetail(detail, name);
    } catch (err) {
      console.error(err);
      if (req !== this._reqDetail) return;
      this.detail = null;
      this.detailLoading = false;
      this.status = `${L().statusError}: ${err?.message || err}`;
      this.paintToolbar();
      this.paintWiki();
    }
  }

  /**
   * Apply GetProgram result to wiki state without refetching the navigator list.
   * @param {object|null} detail
   * @param {string} name
   */
  commitProgramDetail(detail, name) {
    this.detail = detail;
    this.detailLoading = false;
    if (detail?.program?.manParsed) {
      const row = (this.programs || []).find((p) => p.name === name);
      if (row) row.manParsed = true;
    }
    if (detail?.parseWarning) {
      const warn = fmt(L().statusParseWarning, { msg: detail.parseWarning });
      this.status = warn;
      this.paintToolbar();
      this.paintWiki();
      this.showToast(warn);
      return;
    }
    this.status = fmt(L().selected, { name });
    this.paintToolbar();
    this.paintWiki();
  }

  async openRaw() {
    if (!this.selected) return;
    this.rawOpen = true;
    this.rawLoading = true;
    this.paintWiki();
    try {
      this.rawText = await AppAPI.GetRawMan(this.selected);
    } catch (err) {
      this.rawText = err?.message || L().rawManUnavailable;
    }
    this.rawLoading = false;
    this.paintWiki();
  }

  showToast(msg) {
    this.toast = msg;
    this.paintWiki();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toast = '';
      this.paintWiki();
    }, 1800);
  }

  async copyText(cmd) {
    if (!cmd || !hasWails()) return;
    try {
      await AppAPI.CopyText(cmd);
      this.showToast(L().toastCopied);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async runCommand(cmd, confirmed) {
    if (!cmd || !hasWails()) return;
    try {
      const res = await AppAPI.RunCommand({ command: cmd, confirmed: !!confirmed });
      if (res?.needsConfirm) {
        this.confirm = { command: cmd, reasons: res.reasons || [], kind: 'command' };
        this.paintWiki();
        return;
      }
      if (res?.started) {
        this.showToast(L().toastRunStarted);
        this.status = L().toastRunStarted;
        this.paintToolbar();
      }
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async runScript(body, confirmed) {
    if (!hasWails()) return;
    // Prefer explicit editor body (SS-21): never silently fall back to a stale
    // draft when the caller passed an empty string after a lost click/race.
    let command = body;
    if (command == null || command === '') {
      command = this.editorBody != null ? this.editorBody : (this.draft.body || '');
    }
    try {
      if (!confirmed) {
        // Persist the exact editor text before launch; avoid paintBuilder here so
        // we do not wipe the panel while the Run click is still settling.
        const draft = await AppAPI.SetScriptBody(command);
        if (draft) {
          this.draft = draft;
          this.editorBody = draft.body != null ? draft.body : command;
        }
      }
      const res = await AppAPI.RunScript({ command, confirmed: !!confirmed });
      if (res?.needsConfirm) {
        this.confirm = { command, reasons: res.reasons || [], kind: 'script' };
        this.paintWiki();
        return;
      }
      if (res?.started) {
        this.showToast(L().toastRunStarted);
        this.paintBuilder();
      }
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
      this.paintBuilder();
    }
  }

  async addToScript(cmd) {
    if (!cmd || !hasWails()) return;
    try {
      if (this.editorBody != null) {
        await AppAPI.SetScriptBody(this.editorBody);
      }
      const draft = await AppAPI.AddToScript(cmd);
      this.applyDraft(draft);
      this.paintWiki();
      this.showToast(fmt(L().toastScriptAdded, { n: this.draft.count }));
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async removeFromScript(cmd) {
    if (!cmd || !hasWails()) return;
    try {
      if (this.editorBody != null) {
        await AppAPI.SetScriptBody(this.editorBody);
      }
      const draft = await AppAPI.RemoveFromScript(cmd);
      this.applyDraft(draft);
      this.paintWiki();
      this.showToast(fmt(L().toastScriptRemoved, { n: this.draft.count }));
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  applyDraft(draft) {
    this.draft = draft || { lines: [], count: 0, body: '' };
    this.editorBody = this.draft.body || '';
    this.paintBuilder();
  }

  async refreshDraft() {
    if (!hasWails()) return;
    try {
      const draft = await AppAPI.ScriptDraft();
      this.applyDraft(draft);
    } catch {
      // ignore
    }
  }

  async refreshSavedScripts() {
    if (!hasWails()) return;
    try {
      const list = await AppAPI.ListCustomScripts();
      this.savedScripts = Array.isArray(list) ? list : [];
      this.paintBuilder();
    } catch {
      // ignore
    }
  }

  async commitEditor(body) {
    if (!hasWails()) return;
    try {
      const draft = await AppAPI.SetScriptBody(body);
      this.applyDraft(draft);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async moveLine(index, dir) {
    if (!hasWails()) return;
    try {
      const draft = await AppAPI.MoveScriptLine(index, dir);
      this.applyDraft(draft);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async removeLine(index) {
    if (!hasWails()) return;
    try {
      const draft = await AppAPI.RemoveScriptLine(index);
      this.applyDraft(draft);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async reorderLines(from, to) {
    if (!hasWails() || from === to) return;
    const lines = [...(this.draft.lines || [])];
    if (from < 0 || from >= lines.length || to < 0 || to >= lines.length) return;
    const [item] = lines.splice(from, 1);
    lines.splice(to, 0, item);
    const body = `${this.draft.shebang || '#!/usr/bin/env bash'}\n${lines.join('\n')}\n`;
    await this.commitEditor(body);
  }

  async clearDraft() {
    if (!hasWails()) return;
    this.savedScriptId = 0;
    const draft = await AppAPI.ClearScriptDraft();
    this.applyDraft(draft);
  }

  async exportScript(body) {
    if (!hasWails()) return;
    let command = body;
    if (command == null || command === '') {
      command = this.editorBody != null ? this.editorBody : (this.draft.body || '');
    }
    try {
      await AppAPI.SetScriptBody(command);
      const path = await AppAPI.ExportScriptDialog(command);
      if (path) this.showToast(fmt(L().toastScriptExported, { path }));
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async saveScript(body) {
    if (!hasWails()) return;
    const name = window.prompt(L().builderSavePrompt, L().builderSaveDefault);
    if (name == null) return;
    const trimmed = name.trim();
    if (!trimmed) {
      this.showToast(L().builderSaveValidation);
      return;
    }
    let command = body;
    if (command == null || command === '') {
      command = this.editorBody != null ? this.editorBody : (this.draft.body || '');
    }
    try {
      const cs = await AppAPI.SaveCustomScript(this.savedScriptId || 0, {
        name: trimmed,
        scriptBody: command,
      });
      this.savedScriptId = cs?.id || 0;
      await this.refreshSavedScripts();
      this.showToast(L().toastScriptSaved);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async loadSavedScript(id) {
    if (!hasWails()) return;
    try {
      const draft = await AppAPI.LoadCustomScript(id);
      this.savedScriptId = id;
      this.applyDraft(draft);
      this.showToast(L().toastScriptLoaded);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async deleteSavedScript(id) {
    if (!hasWails()) return;
    if (!window.confirm(L().builderDeleteConfirm)) return;
    try {
      await AppAPI.DeleteCustomScript(id);
      if (this.savedScriptId === id) this.savedScriptId = 0;
      await this.refreshSavedScripts();
      this.showToast(L().toastScriptDeleted);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async exportBackup() {
    if (!hasWails()) return;
    try {
      const path = await AppAPI.ExportBackupDialog();
      if (path) this.showToast(fmt(L().toastBackupExported, { path }));
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async importBackup() {
    if (!hasWails()) return;
    try {
      const res = await AppAPI.ImportBackupDialog();
      if (!res) return;
      this.showToast(fmt(L().toastBackupImported, {
        sn: res.snippetsAdded || 0,
        sc: res.scriptsAdded || 0,
      }));
      await this.refreshSavedScripts();
      await this.reloadList();
      if (this.selected) await this.reloadDetail();
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  openSnippetEdit(id) {
    const sn = (this.detail?.snippets || []).find((s) => s.id === id);
    if (!sn) return;
    this.snippetForm = {
      open: true,
      id: sn.id,
      title: sn.title || '',
      command: sn.command || '',
      tags: sn.tags || '',
      error: '',
    };
    this.paintWiki();
  }

  async saveSnippet(fields) {
    if (!this.detail?.program?.id || !hasWails()) return;
    const title = (fields.title || '').trim();
    const command = (fields.command || '').trim();
    const tags = (fields.tags || '').trim();
    if (!title || !command) {
      this.snippetForm = { ...this.snippetForm, open: true, error: L().snippetValidation };
      this.paintWiki();
      return;
    }
    try {
      if (this.snippetForm.id) {
        await AppAPI.UpdateSnippet(this.snippetForm.id, {
          programId: this.detail.program.id,
          title,
          command,
          tags,
        });
      } else {
        await AppAPI.CreateSnippet({
          programId: this.detail.program.id,
          title,
          command,
          tags,
        });
      }
      this.snippetForm = { open: false, id: 0, title: '', command: '', tags: '', error: '' };
      await this.reloadDetail();
      this.showToast(L().toastSnippetSaved);
    } catch (err) {
      this.snippetForm = { ...this.snippetForm, open: true, error: err?.message || String(err) };
      this.paintWiki();
    }
  }

  async deleteSnippet(id) {
    if (!hasWails()) return;
    if (!window.confirm(L().snippetDeleteConfirm)) return;
    try {
      await AppAPI.DeleteSnippet(id);
      await this.reloadDetail();
      this.showToast(L().toastSnippetDeleted);
    } catch (err) {
      this.showToast(`${L().statusError}: ${err?.message || err}`);
    }
  }

  async reloadDetail() {
    if (!this.selected || !hasWails()) return;
    try {
      this.detail = await AppAPI.GetProgram(this.selected, false);
      this.paintWiki();
    } catch (err) {
      this.status = `${L().statusError}: ${err?.message || err}`;
      this.paintToolbar();
    }
  }

  async cancelIndex() {
    if (!this.busy || !hasWails()) return;
    try {
      await AppAPI.CancelIndex();
      this.status = L().statusCancelled;
      this.paintToolbar();
    } catch (err) {
      console.error(err);
    }
  }

  async runUpdate() {
    if (this.busy || !hasWails()) return;
    this.busy = true;
    this.progress = { done: 0, total: 1 };
    this.status = L().updating;
    this.paintToolbar();
    let ok = false;
    try {
      const res = await AppAPI.UpdateIndex();
      const n = (res?.added || 0) + (res?.updated || 0) + (res?.markedGone || 0);
      this.status = fmt(L().statusUpdated, { n });
      ok = true;
    } catch (err) {
      console.error(err);
      const msg = err?.message || String(err);
      this.status = isCancelledMessage(msg) ? L().statusCancelled : `${L().statusError}: ${msg}`;
    }
    this.busy = false;
    this.progress = null;
    this.paintToolbar();
    // Paint PATH names immediately; enrich only after list returns (SS-40).
    await this.reloadList({ keepVisible: true });
    if (ok) this.queueEnrich();
  }

  async runCatalog() {
    if (this.busy || !hasWails()) return;
    this.busy = true;
    this.progress = { done: 0, total: 1 };
    this.status = L().updating;
    this.mode = 'all';
    this.paintToolbar();
    try {
      const res = await AppAPI.SyncRepoCatalog();
      if (res?.status === 'cache_empty') {
        this.status = res.hint || L().statusCacheEmpty;
      } else {
        this.status = fmt(L().statusCatalog, { n: res?.added || 0 });
      }
    } catch (err) {
      console.error(err);
      const msg = err?.message || String(err);
      this.status = isCancelledMessage(msg) ? L().statusCancelled : `${L().statusError}: ${msg}`;
    }
    this.busy = false;
    this.progress = null;
    this.paintToolbar();
    await this.reloadList();
  }
}

/**
 * SS-27 / D13: man parse only for favorites that are not yet parsed/absent.
 * @param {{isInstalled?: boolean, manParsed?: boolean, isFavorite?: boolean, manStatus?: string}|null|undefined} row
 * @returns {boolean}
 */
export function programNeedsManParse(row) {
  if (!row) return false;
  if (!row.isInstalled || !row.isFavorite) return false;
  if (row.manParsed || row.manStatus === 'absent') return false;
  return true;
}

function fmt(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
