/*
 * Buscar sin IA · Utilidades compartidas
 * Lo usan el content script, el service worker, el popup y la página de opciones.
 * Depende de src/config.js (globalThis.ARI_CONFIG).
 *
 * Almacenamiento:
 *   chrome.storage.sync  → "settings", "blockedSites", "researchCustom" (fuentes propias),
 *                          "researchDisabled" (oficiales desactivadas) y el estado de los avisos
 *                          del popup: "donationPromptDismissed", "donationNextAt", "donationBaseline",
 *                          "reviewPromptDismissed", "reviewStage"
 *   chrome.storage.local → "stats" (contador local) e "installedAt"; nunca salen del navegador
 */
(function (root) {
  'use strict';
  const CFG = root.ARI_CONFIG;

  // ---------------------------------------------------------------- fechas

  /** true si "AAAA-MM-DD" es una fecha real. */
  function isValidIsoDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }

  /** Fecha de hoy en formato AAAA-MM-DD (hora local). */
  function todayIso() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  /** Acepta una fecha si es real y está entre MIN_BEFORE_DATE y hoy. */
  function sanitizeBeforeDate(value) {
    if (!isValidIsoDate(value)) return CFG.DEFAULT_BEFORE_DATE;
    if (value < CFG.MIN_BEFORE_DATE) return CFG.MIN_BEFORE_DATE;
    const today = todayIso();
    return value > today ? today : value;
  }

  // -------------------------------------------------------------- dominios

  /**
   * Normaliza lo que escribe el usuario en "Mis sitios bloqueados".
   * "  HTTPS://www.Pinterest.com/pin/123?x=1 " → "pinterest.com"
   * "*.reddit.com" → "reddit.com"   ·   "ñandú.com" → "xn--and-6ma2c.com"
   * Devuelve null si no es un dominio válido.
   */
  function normalizeDomain(input) {
    if (typeof input !== 'string') return null;
    let value = input.trim().toLowerCase().replace(/\s+/g, '');
    if (!value) return null;
    value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ''); // esquema (https://, http://...)
    value = value.replace(/^\/\//, '');
    value = value.replace(/^[^@/]*@/, '');                 // usuario:clave@
    value = value.split(/[/?#\\]/)[0];                     // ruta, query, hash
    value = value.replace(/:\d*$/, '');                    // puerto
    value = value.replace(/^\*\./, '').replace(/^\.+|\.+$/g, '');
    if (!value) return null;
    let host;
    try {
      host = new URL('http://' + value).hostname; // convierte IDN a punycode
    } catch (_) {
      return null;
    }
    host = host.replace(/^www\d*\./, '').replace(/\.$/, '');
    if (host.length > 253 || !host.includes('.')) return null;
    const labels = host.split('.');
    const labelOk = (l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l);
    if (!labels.every(labelOk)) return null;
    if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels[labels.length - 1])) return null; // TLD sin números
    return host;
  }

  /** Limpia una lista de dominios: normaliza, quita repetidos y aplica el límite. */
  function sanitizeSites(list, max) {
    if (!Array.isArray(list)) return [];
    const limit = max || CFG.MAX_BLOCKED_SITES;
    const out = [];
    const seen = new Set();
    for (const item of list) {
      const d = normalizeDomain(item);
      if (d && !seen.has(d)) {
        seen.add(d);
        out.push(d);
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  // ------------------------------------------------------ modo investigación

  /** Todos los dominios de la lista oficial (src/sources.js). */
  function officialSources() {
    const src = root.ARI_SOURCES;
    if (!src) return [];
    return src.groups.flatMap((g) => g.domains);
  }

  /**
   * Índice de fuentes de una persona: oficiales, oficiales que desactivó y propias.
   * Se consulta con isSourceAllowed(host, índice).
   */
  function sourceIndex(state) {
    return {
      official: new Set(officialSources()),
      disabled: new Set(state.researchDisabled || []),
      custom: new Set(state.researchCustom || [])
    };
  }

  /**
   * true si el resultado viene de una fuente permitida. Las propias siempre cuentan;
   * una oficial deja de contar si la persona desactivó ese dominio o uno padre
   * (desactivar wikipedia.org también desactiva es.wikipedia.org).
   */
  function isSourceAllowed(host, idx) {
    if (hostInSet(host, idx.custom)) return true;
    return hostInSet(host, idx.official) && !hostInSet(host, idx.disabled);
  }

  /** true si host o alguno de sus dominios padre está en el Set (es.wikipedia.org → wikipedia.org). */
  function hostInSet(host, set) {
    if (!host || !set || !set.size) return false;
    let h = host.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
    for (;;) {
      if (set.has(h)) return true;
      const dot = h.indexOf('.');
      if (dot < 0) return false;
      h = h.slice(dot + 1);
      if (!h.includes('.')) return false; // no comparar contra el TLD solo
    }
  }

  /** true si host es el dominio bloqueado o uno de sus subdominios. */
  function hostMatches(host, domains) {
    if (!host) return false;
    const h = host.toLowerCase().replace(/\.$/, '');
    for (const d of domains) {
      if (h === d || h.endsWith('.' + d)) return true;
    }
    return false;
  }

  // ---------------------------------------------------------- configuración

  /** Devuelve una configuración completa y válida a partir de cualquier objeto. */
  function sanitizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    for (const [key, def] of Object.entries(CFG.DEFAULT_SETTINGS)) {
      const v = src[key];
      out[key] = typeof v === typeof def ? v : def;
    }
    out.beforeDate = sanitizeBeforeDate(out.beforeDate);
    if (!Object.prototype.hasOwnProperty.call(CFG.FOCUS_TEXT_SIZES, out.focusTextSize)) {
      out.focusTextSize = CFG.DEFAULT_SETTINGS.focusTextSize;
    }
    return out;
  }

  /** Lee configuración, sitios bloqueados y estado del aviso de donación. */
  async function loadState() {
    const data = await chrome.storage.sync.get(['settings', 'blockedSites', 'donationPromptDismissed', 'reviewPromptDismissed',
      'donationNextAt', 'donationBaseline', 'reviewStage', 'researchCustom', 'researchDisabled']);
    return {
      settings: sanitizeSettings(data.settings),
      blockedSites: sanitizeSites(data.blockedSites),
      donationPromptDismissed: data.donationPromptDismissed === true,
      reviewPromptDismissed: data.reviewPromptDismissed === true,
      donationNextAt: Number.isSafeInteger(data.donationNextAt) && data.donationNextAt > 0 ? data.donationNextAt : 0,
      donationBaseline: Number.isSafeInteger(data.donationBaseline) && data.donationBaseline > 0 ? data.donationBaseline : 0,
      reviewStage: Number.isSafeInteger(data.reviewStage) && data.reviewStage > 0 ? data.reviewStage : 0,
      researchCustom: sanitizeSites(data.researchCustom, CFG.MAX_CUSTOM_SOURCES),
      researchDisabled: sanitizeSites(data.researchDisabled, officialSources().length || CFG.MAX_CUSTOM_SOURCES)
    };
  }

  // ------------------------------------------------ avisos del popup (donación y reseña)
  const DAY = 86400000;

  /** true si toca mostrar el mensaje de donación (ver DONATION_* en config.js). */
  function donationDue(st, total, now) {
    if (st.donationPromptDismissed || total < CFG.DONATION_PROMPT_THRESHOLD) return false;
    if (now < (st.donationNextAt || 0)) return false;
    // La primera vez basta el umbral; después, que se haya seguido usando.
    return !st.donationBaseline || total - st.donationBaseline >= CFG.DONATION_REPEAT_MIN_HIDDEN;
  }

  /** Lo que se guarda al responder el mensaje de donación. */
  function donationAnswer(answer, total, now) {
    if (answer === 'never') return { donationPromptDismissed: true };
    const days = answer === 'support' ? CFG.DONATION_AFTER_SUPPORT_DAYS : CFG.DONATION_REPEAT_DAYS;
    return { donationNextAt: now + days * DAY, donationBaseline: Math.max(1, total) };
  }

  /** true si toca pedir una reseña (ver REVIEW_* en config.js). */
  function reviewDue(st, total, installedAt, now) {
    const stage = st.reviewStage || 0;
    if (st.reviewPromptDismissed || stage >= CFG.REVIEW_PROMPT_DAYS.length) return false;
    if (!Number.isSafeInteger(installedAt) || total < CFG.REVIEW_PROMPT_MIN_HIDDEN) return false;
    return (now - installedAt) / DAY >= CFG.REVIEW_PROMPT_DAYS[stage];
  }

  /** Lo que se guarda al responder el de reseña: «Ahora no» salta a la próxima fecha que aún no llega. */
  function reviewAnswer(answer, installedAt, now) {
    if (answer !== 'later') return { reviewPromptDismissed: true };
    const days = Number.isSafeInteger(installedAt) ? (now - installedAt) / DAY : 0;
    let stage = CFG.REVIEW_PROMPT_DAYS.findIndex((d) => d > days);
    if (stage < 0) stage = CFG.REVIEW_PROMPT_DAYS.length;
    return { reviewStage: stage };
  }

  /** Cambia una o varias opciones y guarda. */
  async function updateSettings(patch) {
    const { settings } = await chrome.storage.sync.get('settings');
    const next = sanitizeSettings(Object.assign({}, sanitizeSettings(settings), patch));
    await chrome.storage.sync.set({ settings: next });
    return next;
  }

  async function saveBlockedSites(list) {
    const clean = sanitizeSites(list);
    await chrome.storage.sync.set({ blockedSites: clean });
    return clean;
  }

  /** Tipos de bloque activos según la configuración. */
  function enabledTypes(settings, blockedSites) {
    const set = new Set();
    if (!settings.enabled) return set;
    for (const type of CFG.BLOCK_TYPES) {
      const key = CFG.TYPE_SETTING[type];
      if (key ? settings[key] === true : blockedSites.length > 0) set.add(type);
    }
    // El modo investigación oculta también todos los recuadros de Google.
    if (settings.researchMode === true) for (const type of CFG.RESEARCH_HIDES) set.add(type);
    // El modo enfoque también: solo quedan los resultados.
    if (settings.focusMode === true) for (const type of CFG.FOCUS_HIDES) set.add(type);
    return set;
  }

  // -------------------------------------------------------------- contador

  function emptyStats() {
    const byType = {};
    for (const t of CFG.BLOCK_TYPES) byType[t] = 0;
    return { total: 0, byType };
  }

  function sanitizeStats(raw) {
    const out = emptyStats();
    if (!raw || typeof raw !== 'object') return out;
    const num = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
    for (const t of CFG.BLOCK_TYPES) out.byType[t] = num(raw.byType && raw.byType[t]);
    out.total = num(raw.total);
    return out;
  }

  async function loadStats() {
    const { stats } = await chrome.storage.local.get('stats');
    return sanitizeStats(stats);
  }

  // -------------------------------------------------------------- textos

  /** Normaliza un texto para compararlo con las etiquetas de DETECTION. */
  function normalizeLabel(text) {
    return String(text)
      .normalize('NFC')
      .toLowerCase()
      .replace(/[\s ​‎‏]+/g, ' ')
      .replace(/^[\s·•:|›»\-–—]+/, '')
      .replace(/[\s·•:|›»\-–—….]+$/, '')
      .trim();
  }

  /** chrome.i18n.getMessage con respaldo, para no mostrar huecos si falta una clave. */
  function t(key, subs) {
    try {
      return chrome.i18n.getMessage(key, subs) || key;
    } catch (_) {
      return key;
    }
  }

  root.ARI = Object.freeze({
    isValidIsoDate,
    todayIso,
    sanitizeBeforeDate,
    normalizeDomain,
    sanitizeSites,
    hostMatches,
    sanitizeSettings,
    loadState,
    donationDue,
    donationAnswer,
    reviewDue,
    reviewAnswer,
    updateSettings,
    saveBlockedSites,
    officialSources,
    sourceIndex,
    isSourceAllowed,
    hostInSet,
    enabledTypes,
    emptyStats,
    sanitizeStats,
    loadStats,
    normalizeLabel,
    t
  });
})(globalThis);
