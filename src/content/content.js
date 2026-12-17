/*
 * Buscar sin IA · Content script (document_start)
 *
 * Flujo:
 *   1. Arranca un MutationObserver de inmediato (Google carga contenido por partes
 *      y con scroll infinito).
 *   2. Lee la configuración de chrome.storage.sync y hace un primer barrido.
 *   3. Cada lote de nodos nuevos se procesa en un requestAnimationFrame, que corre
 *      justo antes de pintar: lo oculto no llega a verse y el trabajo se agrupa.
 *   4. Si cambia la configuración (chrome.storage.onChanged), se deshace todo y se
 *      vuelve a aplicar al instante, sin recargar.
 *
 * Para ocultar se marca el contenedor con data-ari-hidden="<tipo>" y el CSS hace
 * display:none. Nunca se elimina nada del DOM, así "Mostrar" es inmediato.
 *
 * Todos los selectores y textos están en src/config.js (DETECTION).
 */
(() => {
  'use strict';

  if (globalThis.__ariContentLoaded) return;
  globalThis.__ariContentLoaded = true;

  // Solo en resultados (/search) y en la portada (por el botón de Modo IA).
  const path = location.pathname;
  const IS_SEARCH = path === '/search';
  // Pestañas como Shopping (udm=28), Imágenes (udm=2) o Noticias (tbm=nws).
  const PARAMS = new URLSearchParams(location.search);
  const UDM = PARAMS.get('udm');
  const IS_VERTICAL = IS_SEARCH && (PARAMS.has('tbm') || (UDM !== null && UDM !== '' && UDM !== '14'));
  if (!(IS_SEARCH || path === '/' || path === '/webhp')) return;

  const CFG = globalThis.ARI_CONFIG;
  const U = globalThis.ARI;
  const D = CFG.DETECTION;
  const ATTR = 'data-ari-hidden';
  const HIDDEN_SEL = '[' + ATTR + ']';
  const html = document.documentElement;

  const SEL = {
    roots: D.columnRoots.join(','),
    main: D.mainArea.join(','),
    side: D.sideArea.join(','),
    nav: D.navigationArea.join(','),
    ignoreInside: D.ignoreLabelsInside.join(','),
    organicExclude: D.organicTitleExclude.concat(HIDDEN_SEL).join(','),
    control: D.controlElements.join(','),
    tabWrappers: D.tabWrappers.join(','),
    boundaries: D.blockBoundaries.join(',')
  };

  // ------------------------------------------------- índice de etiquetas por texto
  /** texto normalizado → tipo */
  const LABELS = new Map();
  let maxLabelLength = 0;
  for (const [type, def] of Object.entries(D.types)) {
    for (const list of Object.values(def.labels || {})) {
      for (const text of list) {
        const norm = U.normalizeLabel(text);
        if (!LABELS.has(norm)) LABELS.set(norm, type);
        maxLabelLength = Math.max(maxLabelLength, text.length);
      }
    }
  }
  maxLabelLength = Math.min(D.maxLabelLength, maxLabelLength + 6);

  /** Selectores por aria-label para controles de solo ícono (Modo IA). */
  function ariaSelector(def) {
    const texts = new Set();
    for (const list of Object.values(def.labels || {})) list.forEach((x) => texts.add(x));
    const parts = [];
    for (const text of texts) {
      const safe = text.replace(/["\\]/g, '\\$&');
      parts.push(`:is(a,button,[role="button"],[role="link"],[role="tab"])[aria-label="${safe}" i]`);
    }
    return parts.join(',');
  }

  const TYPE_SELECTORS = {};
  for (const [type, def] of Object.entries(D.types)) {
    TYPE_SELECTORS[type] = {
      containers: (def.containers || []).join(','),
      markers: (def.markers || []).join(','),
      aria: def.matchAriaLabel ? ariaSelector(def) : ''
    };
  }

  // ------------------------------------------------------------------ estado
  const state = {
    ready: false,
    settings: Object.assign({}, CFG.DEFAULT_SETTINGS),
    blockedSites: [],
    sources: null,              // índice de fuentes del modo investigación
    focus: false,               // modo enfoque activo en esta página
    hostsKnown: false,          // en esta página se pudo leer el sitio de algún resultado
    types: new Set(),
    revealed: false,
    noticeClosed: false,
    pending: new Set(),
    rafId: 0,
    counted: new WeakSet(),     // para no contar dos veces el mismo elemento
    statsPending: Object.create(null),
    statsTimer: 0,
    notice: null,
    lastNotice: '',
    card: null,                 // recuadro del modo investigación (pocos resultados)
    cardClosed: false,
    lastCard: '',
    focusList: null,            // lista limpia del modo enfoque
    lastFocusList: ''
  };

  // --------------------------------------------------------------- utilidades
  function qsaWithSelf(rootNode, selector) {
    if (!selector || rootNode.nodeType !== 1) return [];
    const out = rootNode.matches(selector) ? [rootNode] : [];
    for (const el of rootNode.querySelectorAll(selector)) out.push(el);
    return out;
  }

  function isGoogleHost(host) {
    return /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/i.test(host);
  }

  /** Dominio real de un link de resultado (resuelve /url?q=...). */
  function linkHost(a) {
    try {
      let url = new URL(a.href, location.href);
      if (isGoogleHost(url.hostname) && url.pathname === '/url') {
        const target = url.searchParams.get('q') || url.searchParams.get('url');
        if (target) url = new URL(target);
      }
      return url.hostname.toLowerCase();
    } catch (_) {
      return '';
    }
  }

  const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

  /**
   * Dominio que Google muestra en el resultado («https://es.wikipedia.org › wiki › …»).
   * Hace falta porque Google a veces usa enlaces intermedios cifrados
   * («/goto?url=CAES…») que no dicen a qué sitio llevan.
   */
  function citeHost(link) {
    let cite = link.querySelector('cite');
    for (let p = link.parentElement, i = 0; !cite && p && i < 6; p = p.parentElement, i++) {
      if (p.matches(SEL.roots)) break;
      const cites = p.querySelectorAll('cite');
      if (cites.length === 1) cite = cites[0];
      else if (cites.length > 1) break; // ya abarca otros resultados
    }
    if (!cite) return '';
    const text = (cite.textContent || '').trim().toLowerCase().replace(/^https?:\/\//, '');
    const host = text.split(/[\s›/:?#]/)[0].replace(/^www\./, '');
    return DOMAIN_RE.test(host) ? host : '';
  }

  /** Sitio real de un resultado normal: el del enlace o, si es un enlace de Google, el que muestra. */
  function resultHost(link) {
    const host = linkHost(link);
    if (host && !isGoogleHost(host)) return host;
    return citeHost(link);
  }

  function isExternalLink(a) {
    const host = linkHost(a);
    return !!host && !isGoogleHost(host);
  }

  function countOrganic(el) {
    let n = 0;
    for (const h3 of el.querySelectorAll(D.organicTitle)) {
      if (!h3.closest(SEL.organicExclude)) n++;
    }
    return n;
  }

  function countHeadings(el) {
    return el.querySelectorAll('h2, [role="heading"]').length;
  }

  function inArea(el, areas) {
    if (areas === 'page') return true; // la navegación ya se excluyó antes
    if (el.closest(SEL.main)) return true;
    return areas === 'all' && !!el.closest(SEL.side);
  }

  // ------------------------------------------------------- ocultar / mostrar
  function hide(el, type) {
    if (!el || el === html || el === document.body || el.nodeType !== 1) return false;
    if (el.hasAttribute(ATTR)) return false;
    if (el.parentElement && el.parentElement.closest(HIDDEN_SEL)) return false;
    // Nunca ocultar una columna entera ni algo que la contenga.
    if (el.matches(SEL.roots) || el.querySelector(SEL.roots)) return false;
    // Lo que quede adentro se absorbe en este bloque.
    for (const inner of el.querySelectorAll(HIDDEN_SEL)) inner.removeAttribute(ATTR);
    el.setAttribute(ATTR, type);
    if (!state.counted.has(el)) {
      state.counted.add(el);
      bumpStat(type);
    }
    return true;
  }

  function unhideAll() {
    for (const el of document.querySelectorAll(HIDDEN_SEL)) el.removeAttribute(ATTR);
  }

  /**
   * Sube desde una pieza del bloque hasta su contenedor: el hijo directo de una
   * columna de resultados. Se detiene antes si el padre ya incluye resultados
   * normales (a h3) que no son del bloque. Devuelve null si no encuentra una
   * columna conocida (mejor no ocultar que ocultar de más).
   */
  function findBlockRoot(start, maxInner) {
    const limit = countOrganic(start) + (maxInner || 0);
    let node = start;
    for (;;) {
      const parent = node.parentElement;
      if (!parent || parent === document.body || parent === html) return null;
      if (parent.matches(SEL.roots)) return node;
      if (parent.querySelector(SEL.roots)) return node;
      if (countOrganic(parent) > limit) return node;
      if (addsBoundary(parent, node)) return node;
      node = parent;
    }
  }

  /** true si el padre trae paginación o navegación que no está dentro del nodo actual. */
  function addsBoundary(parent, node) {
    for (const el of parent.querySelectorAll(SEL.boundaries)) {
      if (!node.contains(el)) return true;
    }
    return false;
  }

  /**
   * Por qué ocultar un resultado normal, o null si se queda:
   *   "blockedSites" → es de un sitio que la persona bloqueó.
   *   "research"     → el modo investigación está activo y no es de sus fuentes.
   */
  function classifyResult(link) {
    const host = resultHost(link).replace(/^www\./, '');
    if (host && !isGoogleHost(host)) {
      if (state.types.has('blockedSites') && U.hostMatches(host, state.blockedSites)) return 'blockedSites';
      if (state.types.has('research') && state.sources && !U.isSourceAllowed(host, state.sources)) return 'research';
      return null;
    }
    // No se sabe de qué sitio es (enlace cifrado sin dirección visible, típico de foros
    // y redes). El modo investigación solo deja pasar fuentes conocidas, así que lo oculta;
    // pero solo si en esta página sí se pudo leer el sitio de otros resultados. Si no se
    // puede leer ninguno (Google cambió su formato), no se oculta nada.
    if (state.types.has('research') && state.hostsKnown) return 'research';
    return null;
  }

  /** ¿Se puede leer el sitio de al menos un resultado de la página? */
  function refreshHostsKnown() {
    if (state.hostsKnown) return;
    for (const h3 of document.querySelectorAll(D.organicTitle)) {
      const a = h3.closest('a[href]');
      if (!a || h3.closest(SEL.organicExclude) || !inArea(a, 'main')) continue;
      const host = resultHost(a);
      if (host && !isGoogleHost(host)) { state.hostsKnown = true; return; }
    }
  }

  /** Contenedor de un resultado normal (sitios bloqueados y modo investigación). */
  function findResultRoot(link) {
    let node = link;
    for (;;) {
      const parent = node.parentElement;
      if (!parent || parent === document.body || parent === html) return null;
      if (parent.matches(SEL.roots) || parent.querySelector(SEL.roots)) return node;
      // Si el padre trae otro resultado que se queda visible, o un bloque con
      // encabezado propio (p. ej. "Otras preguntas"), nos quedamos aquí.
      let foreign = false;
      for (const h3 of parent.querySelectorAll(D.organicTitle)) {
        const a = h3.closest('a[href]');
        if (a && !node.contains(a) && !classifyResult(a)) {
          foreign = true;
          break;
        }
      }
      if (foreign || countHeadings(parent) > countHeadings(node)) return node;
      node = parent;
    }
  }

  /** Botón, link o pestaña más cercano (estrategia "control"). */
  function findControl(start) {
    const control = start.closest(SEL.control);
    if (!control) return null;
    if (control.matches('a[href]') && isExternalLink(control)) return null;
    if ((control.textContent || '').trim().length > D.maxControlTextLength) return null;
    // Si es una pestaña dentro de un contenedor que solo la tiene a ella, ocultar el contenedor.
    const wrapper = control.parentElement && control.parentElement.closest(SEL.tabWrappers);
    if (wrapper && wrapper.contains(control)) {
      let depth = 0;
      for (let p = control.parentElement; p && p !== wrapper; p = p.parentElement) depth++;
      const controls = wrapper.querySelectorAll('a[href], button, [role="button"]').length;
      if (depth <= 3 && controls <= 1 && !wrapper.matches(SEL.roots)) return wrapper;
    }
    return control;
  }

  // ---------------------------------------------------------------- detección
  function handleLabel(textNode, type) {
    const el = textNode.parentElement;
    if (!el || el.closest(HIDDEN_SEL)) return;
    // Títulos y URLs de resultados normales no son etiquetas de bloque.
    if (el.closest('h3') && el.closest('a[href]')) return;
    if (el.closest('cite')) return;
    const link = el.closest('a[href]');
    if (link && isExternalLink(link)) return;

    const def = D.types[type];
    if (def.strategy === 'control') {
      const control = findControl(el);
      if (control) hide(control, type);
      return;
    }
    if (el.closest(SEL.nav)) return;
    if (SEL.ignoreInside && el.closest(SEL.ignoreInside)) return;
    if (!inArea(el, def.areas)) return;
    const block = findBlockRoot(el, def.maxInnerResults);
    if (block) hideBlock(block, type);
  }

  /** Tipo de la primera etiqueta conocida dentro de un bloque (en orden del documento). */
  function firstLabelType(block) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.nodeValue;
      if (!text || text.length > maxLabelLength) continue;
      const type = LABELS.get(U.normalizeLabel(text));
      if (type && D.types[type].strategy === 'block') return type;
    }
    return null;
  }

  /**
   * Oculta un bloque según el tipo de su PRIMER encabezado. Ej.: una sección
   * «Imágenes» dentro del resumen de IA no oculta el resumen como «imágenes».
   * Si el tipo define "yieldsTo", solo cede ante esos tipos.
   */
  function hideBlock(block, type) {
    const first = firstLabelType(block);
    if (first && first !== type) {
      const yieldsTo = D.types[type].yieldsTo;
      if (yieldsTo && !yieldsTo.includes(first)) {
        hide(block, type);
        return;
      }
      if (state.types.has(first)) hide(block, first);
      return;
    }
    hide(block, type);
  }

  // --------------------------------------------- cuadrículas de productos sin título
  const PRICE_DEF = D.types.shopping && D.types.shopping.priceGrid;
  const PRICE_RE = PRICE_DEF ? new RegExp(PRICE_DEF.pattern) : null;

  function isPriceText(text) {
    return !!PRICE_RE && text.length <= 32 && PRICE_RE.test(text.replace(/\s+/g, ' ').trim());
  }

  function looksLikeProductGrid(block) {
    if (block.querySelectorAll('img').length < PRICE_DEF.minImages) return false;
    if (countOrganic(block) > 0) return false;
    let prices = 0;
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (isPriceText(n.nodeValue || '') && ++prices >= PRICE_DEF.minPrices) return true;
    }
    return false;
  }

  function handlePrices(nodes) {
    const seen = new Set();
    for (const node of nodes) {
      const el = node.parentElement;
      if (!el || !el.isConnected || el.closest(HIDDEN_SEL) || el.closest(SEL.nav)) continue;
      if (el.closest('a[href] h3') || !inArea(el, 'all')) continue;
      if (SEL.ignoreInside && el.closest(SEL.ignoreInside)) continue;
      const block = findBlockRoot(el, 0);
      if (!block || seen.has(block)) continue;
      seen.add(block);
      if (looksLikeProductGrid(block)) hideBlock(block, 'shopping');
    }
  }

  // ------------------------------------------------ fila de filtros de compras/lugares
  const CHIPS = D.filterChips;
  const CHIP_LABELS = new Set();
  if (CHIPS) for (const list of Object.values(CHIPS.labels)) for (const t of list) CHIP_LABELS.add(U.normalizeLabel(t));
  const VERTICAL_LINKS = 'a[href*="udm="], a[href*="tbm="]';

  function chipsWanted() {
    return !!CHIPS && CHIPS.requires.every((t) => state.types.has(t));
  }

  function handleChip(textNode) {
    const el = textNode.parentElement;
    if (!el || el.closest(HIDDEN_SEL)) return;
    if (el.closest('h3, cite') || el.closest(SEL.ignoreInside || 'x-none')) return;
    const control = el.closest(SEL.control + ', [role="checkbox"], [role="option"]');
    if (!control || (control.textContent || '').trim().length > D.maxControlTextLength) return;
    if (control.matches('a[href]') && isExternalLink(control)) return;
    let node = control;
    for (;;) {
      const p = node.parentElement;
      if (!p || p === document.body || p === html) break;
      if (p.matches(SEL.roots) || p.querySelector(SEL.roots)) break;
      if (p.querySelector('input, textarea, form, h3')) break;
      let tabs = false;
      for (const a of p.querySelectorAll(VERTICAL_LINKS)) if (!node.contains(a)) { tabs = true; break; }
      if (tabs) break;
      if ((p.textContent || '').trim().length > CHIPS.maxRowText) break;
      if (p.getBoundingClientRect().height > CHIPS.maxRowHeight) break;
      node = p;
    }
    hide(node, CHIPS.type);
  }

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE', 'svg', 'SVG']);

  function scanLabels(rootNode) {
    const wantPrices = !!PRICE_RE && state.types.has('shopping');
    const wantChips = chipsWanted();
    const prices = [];
    const check = (node) => {
      const text = node.nodeValue;
      if (!text || text.length > maxLabelLength) return;
      const type = LABELS.get(U.normalizeLabel(text));
      if (type && state.types.has(type)) handleLabel(node, type);
      else if (wantChips && CHIP_LABELS.has(U.normalizeLabel(text))) handleChip(node);
      else if (wantPrices && isPriceText(text)) prices.push(node);
    };
    if (rootNode.nodeType === 3) {
      check(rootNode);
      if (prices.length) handlePrices(prices);
      return;
    }
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === 1) {
          if (SKIP_TAGS.has(node.tagName) || node.hasAttribute(ATTR)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const found = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) found.push(n);
    found.forEach(check);
    if (prices.length) handlePrices(prices);
  }

  function scanSelectors(rootNode) {
    for (const type of state.types) {
      const def = D.types[type];
      const sels = TYPE_SELECTORS[type];
      if (!def || !sels) continue;

      if (sels.containers) {
        for (let el of qsaWithSelf(rootNode, sels.containers)) {
          // Sube al contenedor más externo del mismo tipo (#tads sobre data-text-ad).
          for (let p = el.parentElement && el.parentElement.closest(sels.containers); p;
            p = p.parentElement && p.parentElement.closest(sels.containers)) el = p;
          if ((el.textContent || '').trim().length === 0 && !el.querySelector('img, video')) continue;
          hide(el, type);
        }
      }

      const markerSel = [sels.markers, sels.aria].filter(Boolean).join(',');
      if (markerSel) {
        for (const el of qsaWithSelf(rootNode, markerSel)) {
          if (el.closest(HIDDEN_SEL)) continue;
          if (def.strategy === 'control') {
            const control = findControl(el);
            if (control) hide(control, type);
          } else if (inArea(el, def.areas) && !el.closest(SEL.nav)) {
            const block = findBlockRoot(el, def.maxInnerResults);
            if (block) hideBlock(block, type);
          }
        }
      }
    }
  }

  /** Resultados normales: sitios bloqueados y modo investigación. */
  function scanResults(rootNode) {
    if (rootNode.nodeType !== 1) return;
    if (!state.types.has('blockedSites') && !state.types.has('research')) return;
    if (state.types.has('research')) {
      const knewBefore = state.hostsKnown;
      refreshHostsKnown();
      // Recién se supo leer sitios: revisar toda la página (incluidos los que ya pasaron).
      if (!knewBefore && state.hostsKnown) rootNode = html;
    }
    const titles = qsaWithSelf(rootNode, D.organicTitle);
    // El nodo nuevo puede ser un h3 suelto dentro de un link ya existente.
    if (rootNode.matches('h3') && rootNode.closest('a[href]')) titles.push(rootNode);
    for (const h3 of titles) {
      const link = h3.closest('a[href]');
      if (!link || link.closest(HIDDEN_SEL) || link.closest(SEL.nav)) continue;
      if (!inArea(link, 'all')) continue;
      const type = classifyResult(link);
      if (!type) continue;
      // Las respuestas desplegadas de «Otras preguntas» no son resultados sueltos.
      if (type === 'research' && h3.closest(SEL.organicExclude)) continue;
      const box = findResultRoot(link);
      if (box) hide(box, type);
    }
  }

  /**
   * Cuántos resultados normales se ven en la columna central. Solo cuenta los que
   * ocupan lugar en la página: Google deja títulos guardados sin mostrar (por
   * ejemplo, en bloques que se despliegan al volver de un resultado).
   */
  function visibleResults() {
    let n = 0;
    for (const h3 of document.querySelectorAll(D.organicTitle)) {
      if (!h3.closest(SEL.organicExclude) && inArea(h3, 'main') && h3.getClientRects().length > 0) n++;
    }
    return n;
  }

  function scanNode(rootNode) {
    if (state.types.size) {
      scanSelectors(rootNode);
      scanLabels(rootNode);
      scanResults(rootNode);
    }
  }

  // ------------------------------------------------------------ modo enfoque
  // Con el modo enfoque, los resultados web se muestran como una lista limpia propia
  // (en una sombra cerrada), armada con lo que ya está en la página: ícono, sitio,
  // dirección, título y texto. La lista de Google (#rso) queda plegada pero sigue en
  // la página, así el resto de la extensión la sigue leyendo igual. Si no se
  // reconoce ningún resultado, no se cambia nada y Google se ve como siempre.
  const FOCUS_ATTR = 'data-ari-focuslist';
  const SNIPPET_MAX = 320;

  function textOf(el) {
    return (el && el.textContent ? el.textContent : '').replace(/\s+/g, ' ').trim();
  }

  /** Cuántos títulos visibles hay. Los ocultos no cuentan: en un resultado traducido, Google guarda el título original escondido. */
  function visibleTitles(el) {
    let n = 0;
    for (const h3 of el.querySelectorAll(D.organicTitle)) if (h3.getClientRects().length) n++;
    return n;
  }

  /** Sube desde el link mientras el contenedor tenga un solo título visible: ese es el resultado. */
  function resultBox(link) {
    let node = link;
    for (let parent = node.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (parent.matches(SEL.roots) || visibleTitles(parent) > 1) break;
      node = parent;
    }
    return node;
  }

  /**
   * Nombre del sitio («Wikipedia»): un texto corto justo antes de la dirección
   * (<cite>), en el mismo grupo. Si no aparece, se usa el dominio.
   */
  function siteName(box, cite, title) {
    if (!cite) return '';
    let scope = cite.parentElement;
    for (let i = 0; scope && i < 3 && box.contains(scope); i++, scope = scope.parentElement) {
      for (const el of scope.querySelectorAll('span, div')) {
        if (el.children.length || el.closest('h3, cite')) continue;
        if (!(el.compareDocumentPosition(cite) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        const t = textOf(el);
        if (t.length > 1 && t.length <= 60 && t !== title && !/^[›·—|]/.test(t)) return t;
      }
    }
    return '';
  }

  /** Texto del resultado: el bloque de texto más largo que no es un link. */
  function snippetOf(box, title) {
    let best = '';
    const marked = box.querySelector('[data-sncf]');
    if (marked && textOf(marked).length >= 30) best = textOf(marked);
    if (!best) {
      for (const el of box.querySelectorAll('div, span')) {
        if (el.closest('a[href], cite') || el.querySelector('a[href], h3, cite')) continue;
        const t = textOf(el);
        if (t.length > best.length && t !== title) best = t;
      }
      if (best.length < 30) best = '';
    }
    return best.length > SNIPPET_MAX ? best.slice(0, SNIPPET_MAX - 1).replace(/\s+\S*$/, '') + '…' : best;
  }

  function extractResult(h3) {
    const link = h3.closest('a[href]');
    const title = textOf(h3);
    if (!link || !title) return null;
    const box = resultBox(link);
    const cite = box.querySelector('cite');
    let icon = '';
    for (const img of box.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      if (r.width > 0 && r.width <= 40 && /^(data:image\/|https:\/\/)/.test(img.src || '')) { icon = img.src; break; }
    }
    const host = (resultHost(link) || '').replace(/^www\./, '');
    return {
      href: link.href,
      title,
      site: siteName(box, cite, title) || host,
      url: cite ? textOf(cite).replace(/^https?:\/\/(www\.)?/, '') : host,
      icon,
      snippet: snippetOf(box, title)
    };
  }

  function collectFocusItems(rso) {
    const items = [];
    const seen = new Set();
    for (const h3 of rso.querySelectorAll(D.organicTitle)) {
      // getClientRects: Google guarda títulos sin mostrar; esos no van.
      if (h3.closest(SEL.organicExclude) || h3.getClientRects().length === 0) continue;
      const item = extractResult(h3);
      if (!item || seen.has(item.href)) continue;
      seen.add(item.href);
      items.push(item);
    }
    return items;
  }

  const FOCUS_CSS = `
    :host { all: initial; display: block; max-width: 652px; margin: 4px 0 20px; }
    .list {
      --text: #202124; --muted: #4d5156; --link: #1a0dab; --visited: #681da8; --hover: #f3f6fb; --line: #e3e3e3; --focus: #1a0dab;
      font: 14px/1.5 arial, sans-serif; color: var(--text);
    }
    .list.dark {
      --text: #e8eaed; --muted: #bdc1c6; --link: #8ab4f8; --visited: #c58af9; --hover: #2a2b2e; --line: #3c4043; --focus: #8ab4f8;
    }
    ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    li { position: relative; padding: 10px 14px; border-radius: 12px; }
    li:hover { background: var(--hover); }
    li:has(a:focus-visible) { outline: 2px solid var(--focus); outline-offset: 0; }
    .src { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .icon { flex: none; width: 18px; height: 18px; border-radius: 50%; object-fit: contain; }
    .initial { display: grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--muted); background: var(--hover); border: 1px solid var(--line); box-sizing: border-box; }
    .who { min-width: 0; display: flex; flex-direction: column; }
    .site { font-size: 14px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .url { font-size: 12px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    h3 { margin: 6px 0 4px; font-size: 20px; line-height: 1.3; font-weight: 400; }
    a { color: var(--link); text-decoration: none; outline: none; }
    a:visited { color: var(--visited); }
    li:hover a { text-decoration: underline; }
    /* Toda la fila sirve para hacer clic en el resultado. */
    a::after { content: ""; position: absolute; inset: 0; border-radius: 12px; }
    p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.65; }
    :host-context(html[data-ari-dyslexic]) .list { font-family: "ARI OpenDyslexic", arial, sans-serif; }
    :host-context(html[data-ari-dyslexic]) h3 { font-size: 18px; }
    :host-context(html[data-ari-dyslexic]) p { font-size: 14px; }
    @media print { :host { display: none; } }
  `;

  function buildFocusList(items) {
    const host = document.createElement('div');
    host.setAttribute('data-ari-focus-list', '');
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = FOCUS_CSS;
    const section = document.createElement('section');
    section.className = 'list' + (pageIsDark() ? ' dark' : '');
    section.setAttribute('aria-label', U.t('focusListRegion'));
    const ol = document.createElement('ol');
    for (const it of items) {
      const li = document.createElement('li');
      const src = document.createElement('div');
      src.className = 'src';
      if (it.icon) {
        const img = document.createElement('img');
        img.className = 'icon';
        img.alt = '';
        img.src = it.icon;
        src.append(img);
      } else {
        // Sin ícono: un círculo con la inicial, para que todo quede alineado.
        const ph = document.createElement('span');
        ph.className = 'icon initial';
        ph.setAttribute('aria-hidden', 'true');
        ph.textContent = (it.site || '?').replace(/^www\./, '').charAt(0).toUpperCase();
        src.append(ph);
      }
      const who = document.createElement('div');
      who.className = 'who';
      const site = document.createElement('span');
      site.className = 'site';
      site.textContent = it.site;
      who.append(site);
      if (it.url && it.url !== it.site) {
        const url = document.createElement('span');
        url.className = 'url';
        url.textContent = it.url;
        who.append(url);
      }
      src.append(who);
      const h3 = document.createElement('h3');
      const a = document.createElement('a');
      a.href = it.href;
      a.textContent = it.title;
      h3.append(a);
      li.append(src, h3);
      if (it.snippet) {
        const p = document.createElement('p');
        p.textContent = it.snippet;
        li.append(p);
      }
      ol.append(li);
    }
    section.append(ol);
    shadow.append(style, section);
    return host;
  }

  function removeFocusList() {
    if (state.focusList) state.focusList.remove();
    state.focusList = null;
    state.lastFocusList = '';
    html.removeAttribute(FOCUS_ATTR);
  }

  function updateFocusList() {
    const rso = document.getElementById('rso');
    const items = state.focus && !state.revealed && rso && document.body ? collectFocusItems(rso) : [];
    if (!items.length) {
      removeFocusList();
      return;
    }
    const signature = pageIsDark() + '\n' + items.map((i) => [i.href, i.title, i.site, i.url, i.icon.length, i.snippet].join('|')).join('\n');
    if (state.focusList && state.focusList.isConnected && signature === state.lastFocusList) return;
    if (state.focusList) state.focusList.remove();
    state.focusList = buildFocusList(items);
    state.lastFocusList = signature;
    rso.before(state.focusList);
    html.setAttribute(FOCUS_ATTR, '');
  }

  let dyslexicLoaded = false;
  function loadDyslexicFont() {
    if (dyslexicLoaded || typeof FontFace !== 'function') return;
    dyslexicLoaded = true;
    // La letra va dentro de la extensión (fonts/); no se descarga nada de internet.
    try {
      for (const [file, weight] of [['OpenDyslexic-Regular.woff2', '400'], ['OpenDyslexic-Bold.woff2', '700']]) {
        const face = new FontFace('ARI OpenDyslexic', 'url("' + chrome.runtime.getURL('fonts/' + file) + '") format("woff2")',
          { weight, style: 'normal', display: 'swap' });
        document.fonts.add(face);
        face.load().catch(() => {});
      }
    } catch (_) { /* extensión recargada */ }
  }

  function applyFocus() {
    const s = state.settings;
    state.focus = IS_SEARCH && !IS_VERTICAL && s.enabled && s.focusMode;
    if (state.focus) {
      html.setAttribute('data-ari-focus', s.focusTextSize || 'normal');
      if (s.focusDyslexicFont) {
        html.setAttribute('data-ari-dyslexic', '');
        loadDyslexicFont();
      } else {
        html.removeAttribute('data-ari-dyslexic');
      }
    } else {
      html.removeAttribute('data-ari-focus');
      html.removeAttribute('data-ari-dyslexic');
    }
  }

  // ------------------------------------------------- MutationObserver agrupado
  function schedule() {
    if (!state.rafId) state.rafId = requestAnimationFrame(processPending);
  }

  function processPending() {
    state.rafId = 0;
    if (!state.ready || !state.settings.enabled || (state.types.size === 0 && !state.focus)) {
      state.pending.clear();
      return;
    }
    const nodes = state.pending;
    state.pending = new Set();
    for (const node of nodes) {
      if (!node.isConnected) continue;
      // Si un ancestro también está en la lista, ese barrido ya lo cubre.
      let covered = false;
      for (let p = node.parentNode; p; p = p.parentNode) {
        if (nodes.has(p)) { covered = true; break; }
      }
      if (covered) continue;
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (el && el.closest(HIDDEN_SEL)) continue;
      scanNode(node);
    }
    updateNotice();
    updateFocusList();
    updateResearchCard();
  }

  const observer = new MutationObserver((records) => {
    if (state.ready && (!state.settings.enabled || (state.types.size === 0 && !state.focus))) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node === state.notice || node === state.card || node === state.focusList) continue;
        if (node.nodeType === 1) state.pending.add(node);
        else if (node.nodeType === 3 && node.parentElement) state.pending.add(node.parentElement);
      }
    }
    if (state.pending.size) schedule();
  });
  observer.observe(html, { childList: true, subtree: true });

  // ------------------------------------------------------- aplicar configuración
  function apply() {
    state.types = U.enabledTypes(state.settings, state.blockedSites);
    if (IS_VERTICAL) {
      for (const t of Array.from(state.types)) if (!D.typesOnVerticals.includes(t)) state.types.delete(t);
    }
    html.setAttribute('data-ari-hide', Array.from(state.types).join(' '));
    html.setAttribute('data-ari-ready', '');
    unhideAll();
    state.pending.clear();
    if (!state.settings.enabled) setReveal(false);
    applyFocus();
    if (state.types.size || state.focus) scanNode(html);
    updateNotice();
    updateFocusList();
    updateResearchCard();
  }

  async function loadAndApply() {
    try {
      const st = await U.loadState();
      state.settings = st.settings;
      state.blockedSites = st.blockedSites;
      state.sources = U.sourceIndex(st);
    } catch (_) {
      // Si no se puede leer (p. ej. extensión recién actualizada), quedan los predeterminados.
    }
    state.ready = true;
    apply();
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync' && (changes.settings || changes.blockedSites || changes.researchCustom || changes.researchDisabled)) {
        loadAndApply();
      }
    });
  } catch (_) { /* contexto invalidado */ }

  // ------------------------------------------------------------------ contador
  function bumpStat(type) {
    state.statsPending[type] = (state.statsPending[type] || 0) + 1;
    if (!state.statsTimer) state.statsTimer = setTimeout(flushStats, 2000);
  }

  function flushStats() {
    clearTimeout(state.statsTimer);
    state.statsTimer = 0;
    const counts = state.statsPending;
    state.statsPending = Object.create(null);
    if (!Object.keys(counts).length) return;
    try {
      const p = chrome.runtime.sendMessage({ type: 'ari:stats', counts });
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* extensión recargada: se pierde este lote, no pasa nada */ }
  }

  addEventListener('pagehide', flushStats);

  // ------------------------------------------------------------ aviso en página
  function setReveal(on) {
    state.revealed = !!on;
    if (state.revealed) html.setAttribute('data-ari-reveal', '');
    else html.removeAttribute('data-ari-reveal');
  }

  function pageIsDark() {
    try {
      const bg = getComputedStyle(document.body).backgroundColor;
      const m = bg.match(/\d+(\.\d+)?/g);
      if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) > 0)) {
        const [r, g, b] = m.map(Number);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
      }
    } catch (_) { /* sin body todavía */ }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }

  const NOTICE_CSS = `
    :host { all: initial; position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; }
    .pill {
      --bg: #fffaf4; --fg: #3b2a20; --muted: #7a6455; --line: #ead9c8; --accent: #a8461b; --focus: #c4622d;
      display: flex; align-items: center; gap: 6px; max-width: calc(100vw - 32px);
      font: 13px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      color: var(--fg); background: var(--bg); border: 1px solid var(--line);
      border-radius: 999px; padding: 5px 6px 5px 12px; box-shadow: 0 2px 10px rgba(60, 35, 20, .14);
    }
    .pill.dark { --bg: #2a221d; --fg: #f4ebe3; --muted: #c2b2a5; --line: #4a3b31; --accent: #f2a774; --focus: #f2a774; }
    .msg { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mode { font-weight: 700; color: var(--accent); white-space: nowrap; }
    .mode::after { content: " ·"; color: var(--muted); font-weight: 400; }
    .sep { color: var(--muted); }
    button {
      font: inherit; color: var(--accent); background: transparent; border: 0; cursor: pointer;
      padding: 3px 6px; border-radius: 999px; font-weight: 600;
    }
    button:hover { text-decoration: underline; }
    button:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px; }
    .close { color: var(--muted); font-weight: 400; font-size: 16px; line-height: 1; padding: 2px 7px; }
    @media (prefers-reduced-motion: no-preference) { .pill { animation: in .18s ease-out; } }
    @keyframes in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    :host-context(html[data-ari-focus][data-ari-dyslexic]) .pill { font-family: "ARI OpenDyslexic", system-ui, sans-serif; font-size: 12px; }
    @media print { :host { display: none; } }
  `;

  function buildNotice() {
    const host = document.createElement('div');
    host.setAttribute('data-ari-notice', '');
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = NOTICE_CSS;
    const pill = document.createElement('div');
    pill.className = 'pill' + (pageIsDark() ? ' dark' : '');
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    pill.setAttribute('aria-label', U.t('noticeRegion'));
    const mode = document.createElement('span');
    mode.className = 'mode';
    mode.hidden = true;
    const msg = document.createElement('span');
    msg.className = 'msg';
    const sep = document.createElement('span');
    sep.className = 'sep';
    sep.setAttribute('aria-hidden', 'true');
    sep.textContent = '·';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'toggle';
    toggle.addEventListener('click', () => {
      setReveal(!state.revealed);
      updateNotice(true);
      updateFocusList();
      updateResearchCard();
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close';
    close.textContent = '×';
    close.setAttribute('aria-label', U.t('noticeClose'));
    close.title = U.t('noticeClose');
    close.addEventListener('click', () => {
      state.noticeClosed = true;
      updateNotice();
    });
    pill.append(mode, msg, sep, toggle, close);
    shadow.append(style, pill);
    host._ari = { mode, msg, toggle };
    return host;
  }

  function updateNotice(force) {
    const count = document.querySelectorAll(HIDDEN_SEL).length;
    const show = IS_SEARCH && state.ready && state.settings.enabled && state.settings.showPageNotice &&
      !state.noticeClosed && count > 0;

    if (!show) {
      if (state.notice) {
        state.notice.remove();
        state.notice = null;
      }
      if (count === 0 && state.revealed) setReveal(false);
      state.lastNotice = '';
      return;
    }
    if (!document.body) return;
    if (!state.notice) {
      state.notice = buildNotice();
      document.body.appendChild(state.notice);
    }
    const research = state.types.has('research');
    // Modo investigación sin ningún resultado de tus fuentes en esta página.
    const empty = research && !state.revealed && visibleResults() === 0 &&
      document.querySelector('[' + ATTR + '="research"]') !== null;
    const key = empty ? 'noticeResearchEmpty'
      : (state.revealed ? 'noticeShowing' : 'noticeHidden') + (count === 1 ? 'One' : 'Many');
    const signature = key + count + research;
    if (signature === state.lastNotice && !force) return;
    state.lastNotice = signature;
    const { mode, msg, toggle } = state.notice._ari;
    mode.hidden = !research;
    mode.textContent = U.t('noticeResearch');
    msg.textContent = U.t(key, [String(count)]);
    toggle.textContent = U.t(state.revealed ? 'noticeHide' : 'noticeShow');
    toggle.setAttribute('aria-pressed', String(state.revealed));
  }

  // ------------------------------------------- recuadro del modo investigación
  // Con el modo investigación pueden quedar pocos resultados en una página: Google
  // trae unos 10 por página y solo algunos son de tus fuentes. El recuadro lo explica,
  // ofrece pasar a la página siguiente, buscar solo en las fuentes principales
  // (otra búsqueda, con «site:») y abrir la búsqueda en Google Académico.
  // Todo son enlaces normales: la extensión no hace ninguna petición de red.

  // Grupo «(site:a OR site:b …)» que agrega el botón de fuentes principales.
  const SITE_GROUP_RE = /\s*\(\s*site:[^\s()]+(?:\s+OR\s+site:[^\s()]+)+\s*\)\s*$/i;
  const MAX_QUERY_WORDS = 32; // Google ignora las palabras que pasan de unas 32

  const LANG_WORDS = {
    es: ['el', 'la', 'los', 'las', 'del', 'por', 'para', 'qué', 'cómo', 'cuál', 'cuándo', 'dónde', 'quién', 'es', 'son', 'una', 'y',
      'con', 'sin', 'porque', 'según', 'entre', 'hay', 'fue', 'su', 'sus', 'más', 'también', 'año', 'años'],
    pt: ['o', 'os', 'do', 'da', 'dos', 'das', 'não', 'qual', 'quais', 'quando', 'onde', 'quem', 'é', 'são', 'uma', 'um', 'e', 'em',
      'com', 'sem', 'porque', 'há', 'foi', 'seu', 'sua', 'mais', 'também', 'ano', 'anos', 'você', 'no', 'na', 'nos', 'nas'],
    en: ['the', 'of', 'and', 'what', 'how', 'why', 'which', 'when', 'where', 'who', 'is', 'are', 'was', 'to', 'in', 'for', 'with',
      'without', 'does', 'do', 'a', 'an', 'its', 'their', 'more', 'also', 'year', 'years', 'between', 'there']
  };

  /** Idioma probable de la búsqueda (es, en o pt); si no se sabe, el de la interfaz. */
  function queryLang(q) {
    const words = q.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
    const score = { es: 0, pt: 0, en: 0 };
    for (const w of words) {
      for (const lang of Object.keys(LANG_WORDS)) if (LANG_WORDS[lang].includes(w)) score[lang]++;
      if (/ñ|¿|¡/.test(w)) score.es += 2;
      if (/ção|ções|ões|ã|õ|lh|nh/.test(w)) score.pt += 2;
    }
    // Empate: el idioma en que se muestra Google y, si no, el del navegador.
    let fallback = (html.lang || '').slice(0, 2).toLowerCase();
    if (!(fallback in score)) {
      try { fallback = (chrome.i18n.getUILanguage() || '').slice(0, 2).toLowerCase(); } catch (_) { /* sin chrome.i18n */ }
    }
    if (!(fallback in score)) fallback = 'es';
    let best = fallback;
    for (const lang of Object.keys(score)) if (score[lang] > score[best]) best = lang;
    return best;
  }

  /** Fuentes principales para esta búsqueda, sin las que la persona desactivó. */
  function mainSources(q) {
    const list = CFG.MAIN_SOURCES[queryLang(q)] || CFG.MAIN_SOURCES.es;
    const allowed = list.filter((d) => !state.sources || U.isSourceAllowed(d, state.sources));
    const words = q.trim().split(/\s+/).filter(Boolean).length;
    // Cada «site:x» cuenta como una palabra y cada «OR» también.
    const room = Math.floor((MAX_QUERY_WORDS - words + 1) / 2);
    return allowed.slice(0, Math.max(0, room));
  }

  function searchUrl(q) {
    const url = new URL(location.href);
    url.searchParams.set('q', q);
    url.searchParams.delete('start');
    url.hash = '';
    return url.href;
  }

  /** Enlace a la página siguiente: el de Google si está, si no se arma con «start». */
  function nextPage() {
    const start = Math.max(0, parseInt(PARAMS.get('start') || '0', 10) || 0);
    const page = Math.floor(start / 10) + 2;
    const own = document.querySelector('a#pnnext[href]');
    if (own) return { href: own.href, page };
    const url = new URL(location.href);
    url.searchParams.set('start', String(start + 10));
    url.hash = '';
    return { href: url.href, page };
  }

  const CARD_CSS = `
    :host { all: initial; display: block; margin: 20px 0 28px; max-width: 652px; }
    .card {
      --bg: #fffaf4; --fg: #3b2a20; --muted: #6f5a4b; --line: #ead9c8; --accent: #a8461b; --accent-fg: #fff;
      --soft: #f7ebde; --focus: #c4622d;
      position: relative; font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 14px;
      padding: 16px 18px;
    }
    .card.dark {
      --bg: #2a221d; --fg: #f4ebe3; --muted: #c2b2a5; --line: #4a3b31; --accent: #f2a774; --accent-fg: #2a1a10;
      --soft: #3a2e26; --focus: #f2a774;
    }
    .tag { font-size: 12px; font-weight: 700; letter-spacing: .02em; color: var(--accent); margin: 0 28px 4px 0; }
    h2, h3 { margin: 0 28px 6px 0; font-size: 16px; line-height: 1.35; font-weight: 700; }
    h3 { font-size: 15px; margin-right: 0; }
    p { margin: 0 0 12px; }
    .hint { color: var(--muted); font-size: 13px; margin: 6px 0 0; }
    .part + .part { border-top: 1px solid var(--line); margin-top: 16px; padding-top: 14px; }
    a.btn {
      display: inline-block; text-decoration: none; font-weight: 600; border-radius: 999px;
      padding: 7px 16px; border: 1px solid var(--accent); color: var(--accent); background: transparent;
    }
    a.btn.primary { background: var(--accent); color: var(--accent-fg); }
    a.btn:hover { background: var(--soft); color: var(--accent); }
    a.btn.primary:hover { filter: brightness(1.08); background: var(--accent); color: var(--accent-fg); }
    a.link { color: var(--accent); font-weight: 600; }
    a:focus-visible, button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .close {
      position: absolute; top: 8px; right: 8px; font: inherit; font-size: 18px; line-height: 1; color: var(--muted);
      background: transparent; border: 0; border-radius: 999px; padding: 4px 8px; cursor: pointer;
    }
    .close:hover { background: var(--soft); }
    :host-context(html[data-ari-focus][data-ari-dyslexic]) .card { font-family: "ARI OpenDyslexic", system-ui, sans-serif; }
    :host-context(html[data-ari-focus]) .card { line-height: 1.65; }
    @media print { :host { display: none; } }
  `;

  function el(tag, props, text) {
    const node = document.createElement(tag);
    if (props) for (const k of Object.keys(props)) node.setAttribute(k, props[k]);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildCard(info) {
    const host = el('div', { 'data-ari-card': '' });
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = el('style', null, CARD_CSS);
    const card = el('section', { class: 'card' + (pageIsDark() ? ' dark' : ''), 'aria-label': U.t('researchCardRegion') });
    card.append(el('p', { class: 'tag' }, U.t('noticeResearch')));

    const close = el('button', { type: 'button', class: 'close', 'aria-label': U.t('noticeClose'), title: U.t('noticeClose') }, '×');
    close.addEventListener('click', () => {
      state.cardClosed = true;
      updateResearchCard();
    });
    card.append(close);

    if (info.siteMode) {
      const part = el('div', { class: 'part' });
      part.append(el('h2', null, U.t('researchCardSiteActive')), el('p', null, U.t('researchCardSiteBody')),
        el('a', { class: 'btn primary', href: searchUrl(info.base) }, U.t('researchCardBack')));
      card.append(part);
    } else {
      const few = el('div', { class: 'part' });
      const title = info.count === 0 ? U.t('researchCardNone')
        : info.count === 1 ? U.t('researchCardOne') : U.t('researchCardFew', [String(info.count)]);
      few.append(el('h2', null, title), el('p', null, U.t('researchCardMore')),
        el('a', { class: 'btn primary', href: info.next.href }, U.t('researchCardNext', [String(info.next.page)])));
      card.append(few);

      if (info.main.length) {
        const main = el('div', { class: 'part' });
        const group = '(' + info.main.map((d) => 'site:' + d).join(' OR ') + ')';
        main.append(el('h3', null, U.t('researchCardMainTitle')),
          el('p', null, U.t('researchCardMainBody', [String(info.main.length), info.main.join(', ')])),
          el('a', { class: 'btn', href: searchUrl(info.base + ' ' + group) }, U.t('researchCardMainButton')));
        card.append(main);
      }
    }

    const scholar = el('div', { class: 'part' });
    const url = new URL(CFG.SCHOLAR_URL);
    url.searchParams.set('q', info.base);
    scholar.append(el('a', { class: 'link', href: url.href, target: '_blank', rel: 'noopener noreferrer' },
      U.t('researchCardScholar') + ' ↗'), el('p', { class: 'hint' }, U.t('researchCardScholarHint')));
    card.append(scholar);

    shadow.append(style, card);
    return host;
  }

  function removeCard() {
    if (state.card) state.card.remove();
    state.card = null;
    state.lastCard = '';
  }

  function updateResearchCard() {
    const rso = document.getElementById('rso');
    const q = (PARAMS.get('q') || '').trim();
    const research = IS_SEARCH && !IS_VERTICAL && state.ready && state.settings.enabled && state.types.has('research');
    // Antes de que termine de cargar, los resultados aún están llegando.
    if (!research || state.revealed || state.cardClosed || !rso || !q || document.readyState === 'loading') {
      removeCard();
      return;
    }
    const siteMode = SITE_GROUP_RE.test(q);
    const count = visibleResults();
    const fewResults = count <= CFG.RESEARCH_CARD_MAX_RESULTS &&
      document.querySelector('[' + ATTR + '="research"]') !== null;
    if (!siteMode && !fewResults) {
      removeCard();
      return;
    }
    const base = q.replace(SITE_GROUP_RE, '').trim() || q;
    const info = { siteMode, count, base, next: nextPage(), main: siteMode ? [] : mainSources(base) };
    const signature = [siteMode, count, info.next.href, info.main.join(' '), pageIsDark()].join('|');
    if (state.card && state.card.isConnected && signature === state.lastCard) return;
    removeCard();
    state.card = buildCard(info);
    state.lastCard = signature;
    // Recordatorio de búsqueda con «site:» arriba; aviso de pocos resultados al final.
    // Con la lista del modo enfoque, el recordatorio va encima de ella.
    if (siteMode) (state.focusList && state.focusList.isConnected ? state.focusList : rso).before(state.card);
    else rso.after(state.card);
  }

  // El aviso necesita <body>; si aún no existe, se reintenta al terminar de cargar.
  document.addEventListener('DOMContentLoaded', () => {
    updateNotice();
    updateFocusList();
    updateResearchCard();
  }, { once: true });

  loadAndApply();
})();
