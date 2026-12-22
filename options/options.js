/* Buscar sin IA · Página de opciones */
(async function () {
  'use strict';
  const CFG = globalThis.ARI_CONFIG;
  const U = globalThis.ARI;
  const t = U.t;
  const $ = (id) => document.getElementById(id);
  const fmt = new Intl.NumberFormat(t('langCode'));
  const EXPORT_FORMAT = 'buscar-sin-ia-settings';

  let state = await U.loadState();
  let stats = await U.loadStats();

  // ------------------------------------------------------------ "Guardado"
  let savedTimer = 0;
  function flashSaved() {
    $('saved').textContent = t('saved');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => { $('saved').textContent = ''; }, 1600);
  }

  function setStatus(el, text, kind) {
    el.textContent = text || '';
    el.classList.toggle('ok', kind === 'ok');
    el.classList.toggle('error', kind === 'error');
  }

  // ------------------------------------------------------------ opciones
  function renderSettings() {
    for (const input of document.querySelectorAll('input[data-setting]')) {
      input.checked = state.settings[input.dataset.setting] === true;
    }
    const date = $('beforeDate');
    if (document.activeElement !== date) date.value = state.settings.beforeDate;
    date.min = CFG.MIN_BEFORE_DATE;
    date.max = U.todayIso();
    date.disabled = !state.settings.beforeDateEnabled;
    for (const btn of document.querySelectorAll('button[data-date]')) {
      btn.disabled = !state.settings.beforeDateEnabled;
      btn.setAttribute('aria-pressed', String(state.settings.beforeDate === btn.dataset.date));
    }
    // Modo enfoque: tamaño y letra solo se usan con el modo encendido.
    const focusOn = state.settings.focusMode;
    for (const radio of document.querySelectorAll('input[name="focusTextSize"]')) {
      radio.checked = state.settings.focusTextSize === radio.value;
      radio.disabled = !focusOn;
    }
    $('focusDyslexicFont').disabled = !focusOn;
    $('focusNeedsOn').hidden = focusOn;
  }

  for (const radio of document.querySelectorAll('input[name="focusTextSize"]')) {
    radio.addEventListener('change', async () => {
      if (!radio.checked) return;
      state.settings = await U.updateSettings({ focusTextSize: radio.value });
      renderSettings();
      flashSaved();
    });
  }

  for (const input of document.querySelectorAll('input[data-setting]')) {
    input.addEventListener('change', async () => {
      state.settings = await U.updateSettings({ [input.dataset.setting]: input.checked });
      renderSettings();
      flashSaved();
    });
  }

  // Fechas sugeridas: un clic las aplica.
  for (const btn of document.querySelectorAll('button[data-date]')) {
    btn.addEventListener('click', async () => {
      $('beforeDate').value = btn.dataset.date;
      $('beforeDate').removeAttribute('aria-invalid');
      setStatus($('dateStatus'), '');
      state.settings = await U.updateSettings({ beforeDate: btn.dataset.date });
      renderSettings();
      flashSaved();
    });
  }

  $('beforeDate').addEventListener('change', async (e) => {
    const value = e.target.value;
    const ok = U.isValidIsoDate(value) && value >= CFG.MIN_BEFORE_DATE && value <= U.todayIso();
    if (!ok) {
      setStatus($('dateStatus'), t('beforeDateInvalid'), 'error');
      e.target.setAttribute('aria-invalid', 'true');
      return;
    }
    e.target.removeAttribute('aria-invalid');
    setStatus($('dateStatus'), '');
    state.settings = await U.updateSettings({ beforeDate: value });
    flashSaved();
  });

  // ---------------------------------------------------------- sitios bloqueados
  function renderSites() {
    const list = $('siteList');
    list.textContent = '';
    for (const site of state.blockedSites) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = site;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn subtle';
      btn.textContent = t('sitesRemove');
      btn.setAttribute('aria-label', t('sitesRemoveAria', [site]));
      btn.addEventListener('click', () => removeSite(site));
      li.append(name, btn);
      list.append(li);
    }
    const n = state.blockedSites.length;
    $('siteEmpty').hidden = n > 0;
    $('siteCount').hidden = n === 0;
    $('siteCount').textContent = t('sitesCount', [fmt.format(n)]);
  }

  $('siteForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('siteInput');
    const status = $('siteStatus');
    const domain = U.normalizeDomain(input.value);
    input.removeAttribute('aria-invalid');
    if (!domain) {
      input.setAttribute('aria-invalid', 'true');
      return setStatus(status, t('sitesInvalid'), 'error');
    }
    if (/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(domain)) {
      input.setAttribute('aria-invalid', 'true');
      return setStatus(status, t('sitesGoogle'), 'error');
    }
    if (state.blockedSites.includes(domain)) return setStatus(status, t('sitesDuplicate', [domain]), 'error');
    if (state.blockedSites.length >= CFG.MAX_BLOCKED_SITES) {
      return setStatus(status, t('sitesLimit', [String(CFG.MAX_BLOCKED_SITES)]), 'error');
    }
    state.blockedSites = await U.saveBlockedSites([...state.blockedSites, domain]);
    input.value = '';
    setStatus(status, t('sitesAdded', [domain]), 'ok');
    renderSites();
    flashSaved();
  });

  async function removeSite(site) {
    state.blockedSites = await U.saveBlockedSites(state.blockedSites.filter((s) => s !== site));
    setStatus($('siteStatus'), t('sitesRemoved', [site]), 'ok');
    renderSites();
    $('siteInput').focus();
    flashSaved();
  }

  // ------------------------------------------------------------------ contador
  const TYPE_LABELS = {
    aiOverview: 'typeAiOverview', aiMode: 'typeAiMode', ads: 'typeAds', shopping: 'typeShopping',
    peopleAlsoAsk: 'typePeopleAlsoAsk', videos: 'typeVideos', images: 'typeImages', places: 'typePlaces', forums: 'typeForums', relatedSearches: 'typeRelatedSearches', blockedSites: 'typeBlockedSites', research: 'typeResearch'
  };

  function renderStats() {
    $('statTotal').textContent = fmt.format(stats.total);
    const dl = $('statTypes');
    dl.textContent = '';
    for (const type of CFG.BLOCK_TYPES) {
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = t(TYPE_LABELS[type]);
      const dd = document.createElement('dd');
      dd.textContent = fmt.format(stats.byType[type]);
      row.append(dt, dd);
      dl.append(row);
    }
  }

  $('resetStats').addEventListener('click', async () => {
    if (!confirm(t('statsResetConfirm'))) return;
    stats = U.emptyStats();
    await chrome.storage.local.set({ stats });
    renderStats();
  });

  // ------------------------------------------------- exportar / importar / reset
  $('exportBtn').addEventListener('click', () => {
    const data = {
      format: EXPORT_FORMAT,
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      blockedSites: state.blockedSites,
      researchCustom: state.researchCustom,
      researchDisabled: state.researchDisabled
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buscar-sin-ia-${U.todayIso()}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('importBtn').addEventListener('click', () => $('importFile').click());

  $('importFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 256 * 1024) throw new Error('too big');
      const data = JSON.parse(await file.text());
      if (!data || data.format !== EXPORT_FORMAT || typeof data.settings !== 'object') throw new Error('format');
      const settings = U.sanitizeSettings(data.settings);
      const blockedSites = U.sanitizeSites(data.blockedSites);
      const researchCustom = U.sanitizeSites(data.researchCustom, CFG.MAX_CUSTOM_SOURCES);
      const official = new Set(U.officialSources());
      const researchDisabled = U.sanitizeSites(data.researchDisabled, official.size).filter((d) => official.has(d));
      await chrome.storage.sync.set({ settings, blockedSites, researchCustom, researchDisabled });
      state = await U.loadState();
      renderAll();
      setStatus($('dataStatus'), t('importDone'), 'ok');
    } catch (_) {
      setStatus($('dataStatus'), t('importError'), 'error');
    }
  });

  $('resetBtn').addEventListener('click', async () => {
    if (!confirm(t('resetConfirm'))) return;
    await chrome.storage.sync.set({ settings: Object.assign({}, CFG.DEFAULT_SETTINGS), blockedSites: [], researchCustom: [], researchDisabled: [] });
    state = await U.loadState();
    renderAll();
    setStatus($('dataStatus'), t('resetDone'), 'ok');
  });

  // ------------------------------------------------------- reportar un problema
  // Rellena de antemano la versión de la extensión, la de Chrome y el idioma para que
  // el reporte sea útil. No se envía nada: GitHub solo recibe lo que el usuario envíe.
  (function setupReportLink() {
    const url = new URL(CFG.ISSUES_URL);
    const chromeVersion = (navigator.userAgent.match(/Chrome\/([\d.]+)/) || [])[1] || '';
    url.searchParams.set('version', chrome.runtime.getManifest().version);
    if (chromeVersion) url.searchParams.set('chrome', chromeVersion);
    url.searchParams.set('idioma', chrome.i18n.getUILanguage());
    $('reportLink').href = url.toString();
  })();

  // Preguntas frecuentes en el sitio, en el idioma de la interfaz (es si no hay otro).
  $('faqLink').href = CFG.FAQ_URLS[(t('langCode') || 'es').slice(0, 2)] || CFG.FAQ_URLS.es;


  // ------------------------------------------------------ modo investigación
  const SOURCES = globalThis.ARI_SOURCES || { total: 0, groups: [] };
  const LANG = (t('langCode') || 'es').slice(0, 2);
  const groupName = (g) => g.name[LANG] || g.name.es;
  const sourceInputs = new Map(); // dominio → [checkbox, ...] (lista por grupos y resultados de búsqueda)

  function suggestUrl(domain) {
    const url = new URL(CFG.SUGGEST_SOURCE_URL);
    if (domain) url.searchParams.set('dominio', domain);
    url.searchParams.set('idioma', chrome.i18n.getUILanguage());
    return url.toString();
  }
  $('suggestSource').href = suggestUrl('');

  /** Estado de una fuente oficial: activa, desactivada, o desactivada por un dominio padre. */
  function sourceState(domain) {
    const disabled = new Set(state.researchDisabled);
    if (disabled.has(domain)) return 'off';
    return U.hostInSet(domain, disabled) ? 'parent-off' : 'on';
  }

  function sourceCheckbox(domain, withGroup) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = domain;
    box.addEventListener('change', () => toggleSource(domain, box.checked));
    const name = document.createElement('span');
    name.textContent = domain;
    label.append(box, name);
    if (withGroup) {
      const grp = document.createElement('span');
      grp.className = 'grp';
      grp.textContent = ' · ' + withGroup;
      name.append(grp);
    }
    if (!sourceInputs.has(domain)) sourceInputs.set(domain, []);
    sourceInputs.get(domain).push(box);
    const li = document.createElement('li');
    li.append(label);
    return li;
  }

  function buildSourceGroups() {
    const root = $('sourceGroups');
    root.textContent = '';
    for (const g of SOURCES.groups) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = groupName(g);
      const n = document.createElement('span');
      n.className = 'n';
      summary.append(title, n);
      const ul = document.createElement('ul');
      ul.className = 'source-list';
      for (const d of g.domains) ul.append(sourceCheckbox(d));
      details.append(summary, ul);
      details._ari = { group: g, n };
      root.append(details);
    }
  }

  function renderSources() {
    let active = 0;
    for (const [domain, boxes] of sourceInputs) {
      const st = sourceState(domain);
      for (const box of boxes) {
        box.checked = st === 'on';
        box.disabled = st === 'parent-off';
      }
    }
    for (const g of SOURCES.groups) for (const d of g.domains) if (sourceState(d) === 'on') active++;
    for (const details of $('sourceGroups').children) {
      const { group, n } = details._ari;
      const on = group.domains.filter((d) => sourceState(d) === 'on').length;
      n.textContent = `${fmt.format(on)}/${fmt.format(group.domains.length)}`;
    }
    $('sourceCount').textContent = t('researchCount', [fmt.format(active), fmt.format(SOURCES.total)]);
  }

  async function toggleSource(domain, on) {
    const disabled = new Set(state.researchDisabled);
    if (on) disabled.delete(domain);
    else disabled.add(domain);
    state.researchDisabled = Array.from(disabled);
    await chrome.storage.sync.set({ researchDisabled: state.researchDisabled });
    renderSources();
    flashSaved();
  }

  $('sourcesEnableAll').addEventListener('click', async () => {
    state.researchDisabled = [];
    await chrome.storage.sync.set({ researchDisabled: [] });
    renderSources();
    flashSaved();
  });

  // Búsqueda con lupa: por dominio o por nombre de grupo.
  function runSearch() {
    const q = $('sourceSearch').value.trim().toLowerCase();
    const results = $('sourceResults');
    const status = $('sourceSearchStatus');
    // Quitar casillas de búsquedas anteriores del índice.
    for (const [d, boxes] of sourceInputs) sourceInputs.set(d, boxes.filter((b) => b.isConnected && !results.contains(b)));
    results.textContent = '';
    if (!q) {
      results.hidden = true;
      $('sourceGroups').hidden = false;
      setStatus(status, '');
      renderSources();
      return;
    }
    const norm = q.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    const matches = [];
    for (const g of SOURCES.groups) {
      const inGroup = groupName(g).toLowerCase().includes(q);
      for (const d of g.domains) if (inGroup || d.includes(norm)) matches.push([d, groupName(g)]);
    }
    $('sourceGroups').hidden = true;
    results.hidden = false;
    if (matches.length) {
      const ul = document.createElement('ul');
      ul.className = 'source-list';
      for (const [d, g] of matches.slice(0, 120)) ul.append(sourceCheckbox(d, g));
      results.append(ul);
      setStatus(status, t('researchMatches', [fmt.format(matches.length)]), 'ok');
    } else {
      const p = document.createElement('p');
      p.className = 'note';
      p.textContent = t('researchNoMatch', [norm]) + ' ';
      const domain = U.normalizeDomain(norm);
      const a = document.createElement('a');
      a.href = suggestUrl(domain || '');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = domain ? t('researchSuggestThis', [domain]) : t('researchSuggest');
      p.append(a);
      results.append(p);
      setStatus(status, '');
    }
    renderSources();
  }
  $('sourceSearch').addEventListener('input', runSearch);

  // Fuentes propias.
  function renderCustom() {
    const list = $('customList');
    list.textContent = '';
    for (const site of state.researchCustom) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = site;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn subtle';
      btn.textContent = t('sitesRemove');
      btn.setAttribute('aria-label', t('sitesRemoveAria', [site]));
      btn.addEventListener('click', async () => {
        state.researchCustom = state.researchCustom.filter((s) => s !== site);
        await chrome.storage.sync.set({ researchCustom: state.researchCustom });
        setStatus($('customStatus'), t('sitesRemoved', [site]), 'ok');
        renderCustom();
        $('customInput').focus();
        flashSaved();
      });
      li.append(name, btn);
      list.append(li);
    }
    $('customEmpty').hidden = state.researchCustom.length > 0;
  }

  $('customForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('customInput');
    const status = $('customStatus');
    const domain = U.normalizeDomain(input.value);
    input.removeAttribute('aria-invalid');
    if (!domain) {
      input.setAttribute('aria-invalid', 'true');
      return setStatus(status, t('sitesInvalid'), 'error');
    }
    if (/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(domain)) {
      input.setAttribute('aria-invalid', 'true');
      return setStatus(status, t('sitesGoogle'), 'error');
    }
    if (state.researchCustom.includes(domain)) return setStatus(status, t('sitesDuplicate', [domain]), 'error');
    const official = new Set(U.officialSources());
    if (official.has(domain) && sourceState(domain) === 'on') return setStatus(status, t('researchAlreadyOfficial', [domain]), 'error');
    if (state.researchCustom.length >= CFG.MAX_CUSTOM_SOURCES) {
      return setStatus(status, t('sitesLimit', [String(CFG.MAX_CUSTOM_SOURCES)]), 'error');
    }
    state.researchCustom = [...state.researchCustom, domain];
    await chrome.storage.sync.set({ researchCustom: state.researchCustom });
    input.value = '';
    setStatus(status, t('sitesAdded', [domain]), 'ok');
    renderCustom();
    flashSaved();
  });

  buildSourceGroups();

  // ------------------------------------------- cambios hechos desde el popup
  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area === 'sync') {
      state = await U.loadState();
      renderSettings();
      renderSites();
      renderSources();
      renderCustom();
    } else if (area === 'local' && changes.stats) {
      stats = U.sanitizeStats(changes.stats.newValue);
      renderStats();
    }
  });

  function renderAll() {
    renderSettings();
    renderSites();
    renderSources();
    renderCustom();
    renderStats();
  }
  renderAll();
})();
