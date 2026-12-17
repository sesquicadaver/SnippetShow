import { L, t } from '../i18n/index.js';

/**
 * Center Wiki panel: man table, snippets CRUD, Copy/Run/+Script actions.
 * @param {HTMLElement} host
 * @param {object} state
 */
export function renderWiki(host, state) {
  const detail = state.detail;
  if (!detail && !state.loading) {
    host.innerHTML = `
      <section class="wiki-panel">
        <div class="wiki-empty">${esc(L().wikiEmpty)}</div>
      </section>
    `;
    return;
  }

  if (state.loading || !detail) {
    host.innerHTML = `
      <section class="wiki-panel">
        <div class="wiki-empty">${esc(L().wikiLoading)}</div>
      </section>
    `;
    return;
  }

  const p = detail.program;
  // D13.4: non-favorite installed command — prompt to «Обрати», no man.
  if (detail.needsFavorite && p.isInstalled && p.kind !== 'package') {
    host.innerHTML = `
      <section class="wiki-panel">
        <header class="wiki-header">
          <h2>${esc(p.name)}</h2>
        </header>
        ${renderDescriptionLead(p, { includeCategory: true })}
        <div class="install-block">
          <p>${esc(L().needsFavoriteHint)}</p>
          <div class="row-actions">
            <button type="button" class="btn btn-primary" data-action="favorite-add">${esc(L().favoriteAdd)}</button>
          </div>
        </div>
        ${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}
      </section>
    `;
    host.querySelector('[data-action="favorite-add"]')?.addEventListener('click', () => {
      state.onFavorite?.(p.name, true);
    });
    return;
  }
  // SS-29: repo packages (and uninstalled stubs) use the install panel, not man flags.
  if (!p.isInstalled || p.kind === 'package') {
    const title = p.kind === 'package' ? (L().packageTitle || L().installTitle) : L().installTitle;
    host.innerHTML = `
      <section class="wiki-panel">
        <header class="wiki-header">
          <h2>${esc(p.name)}</h2>
          <p class="wiki-sub">${esc(title)}</p>
        </header>
        <div class="install-block">
          <h3>${esc(L().installSummary)}</h3>
          <p>${esc(p.summary || '—')}</p>
          ${p.isInstalled ? `
          <p class="muted">${esc(L().packageInstalledHint || L().statusInstalled)}</p>
          ` : `
          <h3>${esc(L().installCommand)}</h3>
          <pre class="install-cmd">${esc(detail.installCommand || '—')}</pre>
          <div class="row-actions">
            ${actionButtons(detail.installCommand || '', 'install')}
          </div>
          <p class="muted">${esc(detail.cacheHint || L().installHint)}</p>
          `}
        </div>
        ${renderSnippetsBlock(detail, state)}
        ${state.confirm ? renderConfirm(state.confirm) : ''}
        ${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}
      </section>
    `;
    bindWikiEvents(host, state, detail);
    return;
  }

  const filter = (state.flagFilter || '').trim().toLowerCase();
  const draftSet = new Set((state.draftLines || []).map((l) => String(l).trim()).filter(Boolean));
  const sourceCommands = detail.commands || [];
  // SS-26: expand cached "-ao{a|s|t|u}" rows for Run/Copy without waiting for reparse.
  const cmds = sourceCommands
    .flatMap((c) => expandBraceOptions(c.flag, c.description))
    .filter((c) => {
      if (!filter) return true;
      return `${c.flag} ${c.description}`.toLowerCase().includes(filter);
    });

  // SS-41: description lead above official man commands (Favorites).
  // SS-44: always include synthetic base-command row (Copy/Run/+Script) above flags.
  host.innerHTML = `
    <section class="wiki-panel">
      <header class="wiki-header">
        <div>
          <h2>${esc(p.name)}</h2>
        </div>
        <div class="wiki-tools">
          <input type="search" class="flag-filter" placeholder="${esc(L().wikiFilterPlaceholder)}"
            value="${esc(state.flagFilter || '')}" autocomplete="off"/>
          <button type="button" class="btn" data-action="raw">${esc(L().rawMan)}</button>
        </div>
      </header>
      ${renderDescriptionLead(p, { includeVersion: true, includeCategory: true })}
      ${detail.parseWarning ? `<p class="form-error" role="status">${esc(fmt(L().statusParseWarning, { msg: detail.parseWarning }))}</p>` : ''}
      <h3 class="wiki-section-title">${esc(L().wikiTitle)}</h3>
      <div class="man-table-wrap">
        <table class="man-table">
          <thead>
            <tr>
              <th class="col-check">${esc(L().colCheck)}</th>
              <th>${esc(L().colFlag)}</th>
              <th>${esc(L().colDesc)}</th>
              <th>${esc(L().colActions)}</th>
            </tr>
          </thead>
          <tbody>
            ${renderManTableBody(p.name, cmds, draftSet, {
              sourceEmpty: sourceCommands.length === 0,
              filterActive: !!filter,
            })}
          </tbody>
        </table>
      </div>
      ${renderSnippetsBlock(detail, state)}
      ${state.rawOpen ? renderRawModal(state) : ''}
      ${state.confirm ? renderConfirm(state.confirm) : ''}
      ${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}
    </section>
  `;

  bindWikiEvents(host, state, detail);
}

/**
 * SS-44: bare program invocation for Script Builder when man has no useful flags.
 * @param {string} program
 * @returns {string}
 */
export function bareCommandLine(program) {
  return commandFromFlag(program, '');
}

/**
 * Man tbody HTML: always lead with base-command row, then flag rows (deduped).
 * @param {string} program
 * @param {Array<{flag:string,description:string,id?:number}>} cmds
 * @param {Set<string>} draftSet
 * @param {{sourceEmpty?: boolean, filterActive?: boolean}} [opts]
 * @returns {string}
 */
export function renderManTableBody(program, cmds, draftSet, opts = {}) {
  const bare = bareCommandLine(program);
  const checkedBare = draftSet.has(bare) ? 'checked' : '';
  const bareRow = `
              <tr class="man-bare-row" data-bare="1">
                <td class="col-check"><input type="checkbox" data-action="check-script" data-cmd="${esc(bare)}" ${checkedBare} title="${esc(L().actionScript)}"/></td>
                <td class="flag"><code>${esc(bare)}</code></td>
                <td>${esc(L().wikiBareCommand || 'Базова команда')}</td>
                <td class="actions">${actionButtons(bare, 'man-bare')}</td>
              </tr>`;

  const flagRows = (cmds || []).filter((c) => commandFromFlag(program, c.flag) !== bare);
  const flagHtml = flagRows.map((c, idx) => {
    const line = commandFromFlag(program, c.flag);
    const checked = draftSet.has(line) ? 'checked' : '';
    const key = c.id != null ? `man-${c.id}` : `man-brace-${idx}-${c.flag}`;
    return `
              <tr>
                <td class="col-check"><input type="checkbox" data-action="check-script" data-cmd="${esc(line)}" ${checked} title="${esc(L().actionScript)}"/></td>
                <td class="flag"><code>${esc(c.flag)}</code></td>
                <td>${esc(c.description)}</td>
                <td class="actions">${actionButtons(line, key)}</td>
              </tr>`;
  }).join('');

  let hint = '';
  if (opts.sourceEmpty && !opts.filterActive) {
    hint = `<tr><td colspan="4" class="muted">${esc(L().wikiNoFlags)}</td></tr>`;
  } else if (opts.filterActive && flagRows.length === 0) {
    hint = `<tr><td colspan="4" class="muted">${esc(L().wikiFilterEmpty || L().wikiNoFlags)}</td></tr>`;
  }

  return `${bareRow}${flagHtml}${hint}`;
}

/**
 * SS-41: lead description block shown in wiki before man / favorite CTA.
 * @param {{summary?: string, version?: string, category?: string}} p
 * @param {{includeVersion?: boolean, includeCategory?: boolean}} [opts]
 * @returns {string}
 */
export function renderDescriptionLead(p, opts = {}) {
  const summary = String(p?.summary || '').trim();
  const meta = [];
  if (opts.includeVersion && p?.version) meta.push(String(p.version));
  if (opts.includeCategory && p?.category) meta.push(String(p.category));
  const text = summary
    ? `<p class="wiki-desc-text">${esc(summary)}</p>`
    : `<p class="wiki-desc-text is-pending">${esc(L().wikiDescPending || '')}</p>`;
  const metaHtml = meta.length
    ? `<p class="wiki-desc-meta">${esc(meta.join(' · '))}</p>`
    : '';
  return `
    <div class="wiki-desc">
      <p class="wiki-desc-label">${esc(L().wikiDescription || L().installSummary)}</p>
      ${text}
      ${metaHtml}
    </div>
  `;
}

function renderSnippetsBlock(detail, state) {
  const snippets = detail.snippets || [];
  const form = state.snippetForm || { open: false, id: 0, title: '', command: '', tags: '' };
  return `
    <aside class="snippets-panel">
      <header class="snippets-header">
        <h3>${esc(L().snippetsTitle)}</h3>
        <button type="button" class="btn btn-primary" data-action="snippet-add">${esc(L().snippetAdd)}</button>
      </header>
      ${form.open ? renderSnippetForm(form) : ''}
      <div class="man-table-wrap snippets-table-wrap">
        <table class="man-table snippets-table">
          <thead>
            <tr>
              <th>${esc(L().snippetColTitle)}</th>
              <th>${esc(L().snippetColCommand)}</th>
              <th>${esc(L().snippetColTags)}</th>
              <th>${esc(L().colActions)}</th>
            </tr>
          </thead>
          <tbody>
            ${snippets.length === 0 ? `
              <tr><td colspan="4" class="muted">${esc(L().snippetsEmpty)}</td></tr>
            ` : snippets.map((s) => `
              <tr>
                <td>${esc(s.title)}</td>
                <td class="flag"><code>${esc(s.command)}</code></td>
                <td class="muted">${esc(s.tags || '—')}</td>
                <td class="actions">
                  ${actionButtons(s.command, `sn-${s.id}`)}
                  <button type="button" class="btn btn-tiny" data-action="snippet-edit" data-id="${s.id}">${esc(L().snippetEdit)}</button>
                  <button type="button" class="btn btn-tiny btn-danger" data-action="snippet-delete" data-id="${s.id}">${esc(L().snippetDelete)}</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </aside>
  `;
}

function renderSnippetForm(form) {
  const isEdit = !!form.id;
  return `
    <form class="snippet-form" data-action="snippet-save">
      <h4>${esc(isEdit ? L().snippetEditTitle : L().snippetAddTitle)}</h4>
      <label>${esc(L().snippetFieldTitle)}
        <input name="title" required value="${esc(form.title || '')}" autocomplete="off"/>
      </label>
      <label>${esc(L().snippetFieldCommand)}
        <input name="command" required value="${esc(form.command || '')}" autocomplete="off" class="mono"/>
      </label>
      <label>${esc(L().snippetFieldTags)}
        <input name="tags" value="${esc(form.tags || '')}" autocomplete="off"/>
      </label>
      ${form.error ? `<p class="form-error">${esc(form.error)}</p>` : ''}
      <div class="form-actions">
        <button type="submit" class="btn btn-primary">${esc(L().snippetSave)}</button>
        <button type="button" class="btn" data-action="snippet-cancel">${esc(L().snippetCancel)}</button>
      </div>
    </form>
  `;
}

function actionButtons(command, key) {
  const payload = esc(command || '');
  return `
    <div class="action-group" data-cmd="${payload}">
      <button type="button" class="btn btn-tiny" data-action="copy" data-key="${esc(key)}" title="${esc(L().actionCopy)}">${esc(L().actionCopy)}</button>
      <button type="button" class="btn btn-tiny" data-action="run" data-key="${esc(key)}" title="${esc(L().actionRun)}">${esc(L().actionRun)}</button>
      <button type="button" class="btn btn-tiny" data-action="script" data-key="${esc(key)}" title="${esc(L().actionScript)}">${esc(L().actionScript)}</button>
    </div>
  `;
}

/**
 * Man OPTIONS often list alternatives as "-a, --all" or leave a trailing comma
 * ("--audible,"). Shell argv must not keep those commas (SS-20 / 2ping fail).
 * @param {string} flag
 * @returns {string}
 */
export function normalizeManFlag(flag) {
  return String(flag || '')
    .split(/,\s*(?=[-−])/)
    .map((s) => s.trim().replace(/[,，]+$/g, ''))
    .filter(Boolean)
    .join(' ');
}

/**
 * Bash builtins that shadow coreutils binaries documented in man (SS-25).
 * `[ --help` must become `/usr/bin/[ --help`, not the `[` builtin (needs `]`).
 * @param {string} program
 * @returns {string}
 */
export function shellSafeProgram(program) {
  if (program === '[') return '/usr/bin/[';
  if (program === 'test') return '/usr/bin/test';
  return String(program || '');
}

/**
 * Expand man brace alternatives like "-ao{a|s|t|u}" into runnable rows (SS-26).
 * @param {string} flag
 * @param {string} description
 * @returns {Array<{flag:string,description:string}>}
 */
export function expandBraceOptions(flag, description) {
  const raw = String(flag || '');
  const m = raw.match(/^(.*)\{([^{}]+)\}(.*)$/);
  if (!m || !m[2].includes('|')) {
    return [{ flag: raw, description: String(description || '') }];
  }
  const [, prefix, inner, suffix] = m;
  return inner
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((alt) => {
      const base = String(description || '').trim();
      const ann = base
        ? `${base} ${t('braceVariant', { alt })}`
        : t('braceVariant', { alt });
      return { flag: `${prefix}${alt}${suffix}`, description: ann };
    });
}

/**
 * @param {string} program
 * @param {string} flag
 * @returns {string}
 */
export function commandFromFlag(program, flag) {
  const prog = shellSafeProgram(program);
  const f = normalizeManFlag(flag);
  if (!f) return prog;
  if (f === program || f.startsWith(`${program} `)) {
    return prog + f.slice(program.length);
  }
  if (f === prog || f.startsWith(`${prog} `)) return f;
  return `${prog} ${f}`;
}

function renderRawModal(state) {
  return `
    <div class="raw-modal" role="dialog" aria-modal="true" aria-label="${esc(L().rawManTitle)}">
      <div class="raw-backdrop"></div>
      <div class="raw-sheet">
        <header>
          <h3>${esc(L().rawManTitle)}</h3>
          <button type="button" class="btn" data-action="close-raw">${esc(L().rawManClose)}</button>
        </header>
        <pre class="raw-body">${state.rawLoading ? esc(L().rawManLoading) : esc(state.rawText || L().rawManUnavailable)}</pre>
      </div>
    </div>
  `;
}

function renderConfirm(confirm) {
  const reasons = (confirm.reasons || []).join(', ');
  return `
    <div class="confirm-modal" role="dialog" aria-modal="true">
      <div class="confirm-backdrop" data-action="confirm-cancel"></div>
      <div class="confirm-sheet">
        <h3>${esc(L().confirmTitle)}</h3>
        <p>${esc(L().confirmBody)}</p>
        <p class="confirm-reasons">${esc(L().confirmReasons)}: <strong>${esc(reasons)}</strong></p>
        <pre class="confirm-cmd">${esc(confirm.command || '')}</pre>
        <div class="form-actions">
          <button type="button" class="btn btn-danger" data-action="confirm-run">${esc(L().confirmRun)}</button>
          <button type="button" class="btn" data-action="confirm-cancel">${esc(L().confirmCancel)}</button>
        </div>
      </div>
    </div>
  `;
}

function bindWikiEvents(host, state, detail) {
  host.querySelector('.flag-filter')?.addEventListener('input', (e) => {
    state.onFlagFilter(e.target.value);
  });
  host.querySelector('[data-action="raw"]')?.addEventListener('click', () => state.onOpenRaw());
  host.querySelector('[data-action="close-raw"]')?.addEventListener('click', () => state.onCloseRaw());
  host.querySelector('.raw-backdrop')?.addEventListener('click', () => state.onCloseRaw());

  host.querySelectorAll('[data-action="copy"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.closest('[data-cmd]')?.getAttribute('data-cmd') || '';
      state.onCopy?.(cmd);
    });
  });
  host.querySelectorAll('[data-action="run"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.closest('[data-cmd]')?.getAttribute('data-cmd') || '';
      state.onRun?.(cmd);
    });
  });
  host.querySelectorAll('[data-action="script"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.closest('[data-cmd]')?.getAttribute('data-cmd') || '';
      state.onAddScript?.(cmd);
    });
  });
  host.querySelectorAll('[data-action="check-script"]').forEach((box) => {
    box.addEventListener('change', () => {
      const cmd = box.getAttribute('data-cmd') || '';
      if (box.checked) {
        state.onAddScript?.(cmd);
      } else {
        state.onRemoveScript?.(cmd);
      }
    });
  });

  host.querySelector('[data-action="snippet-add"]')?.addEventListener('click', () => state.onSnippetAdd?.());
  host.querySelector('[data-action="snippet-cancel"]')?.addEventListener('click', () => state.onSnippetCancel?.());
  host.querySelectorAll('[data-action="snippet-edit"]').forEach((btn) => {
    btn.addEventListener('click', () => state.onSnippetEdit?.(Number(btn.dataset.id)));
  });
  host.querySelectorAll('[data-action="snippet-delete"]').forEach((btn) => {
    btn.addEventListener('click', () => state.onSnippetDelete?.(Number(btn.dataset.id)));
  });
  const form = host.querySelector('form.snippet-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    state.onSnippetSave?.({
      title: String(fd.get('title') || ''),
      command: String(fd.get('command') || ''),
      tags: String(fd.get('tags') || ''),
    });
  });

  host.querySelector('[data-action="confirm-run"]')?.addEventListener('click', () => state.onConfirmRun?.());
  host.querySelectorAll('[data-action="confirm-cancel"]').forEach((el) => {
    el.addEventListener('click', () => state.onConfirmCancel?.());
  });

  // silence unused
  void detail;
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
