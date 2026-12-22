// Prueba de punta a punta con la extensión real cargada en Chromium.
// Sirve páginas de resultados simuladas (tests/fixtures) en URLs reales de Google.
//   node tests/e2e.test.cjs
const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const EXT = path.resolve(__dirname, '..');
const FIX = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8');
const SHOTS = process.env.SHOTS_DIR;

(async () => {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ari-'));
  const context = await chromium.launchPersistentContext(userDir, {
    channel: 'chromium',
    headless: true,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`]
  });
  const requested = [];
  await context.route(/^https:\/\/www\.google\.[a-z.]+\/.*/, (route) => {
    const url = route.request().url();
    requested.push(url);
    const file = url.includes('google.co.uk') ? 'serp-en.html' : url.includes('google.com.ar') ? 'serp-es-2026.html' : url.includes('google.cl') ? 'serp-sin-direcciones.html' : 'serp-es.html';
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: FIX(file) });
  });

  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');
  const extId = sw.url().split('/')[2];
  const setSync = (obj) => sw.evaluate((o) => chrome.storage.sync.set(o), obj);
  const getLocal = () => sw.evaluate(() => chrome.storage.local.get('stats'));
  await sw.evaluate(async () => { for (let i = 0; i < 50; i++) { const { settings } = await chrome.storage.sync.get('settings'); if (settings) return; await new Promise((r) => setTimeout(r, 50)); } });

  const page = await context.newPage();
  await page.goto('https://www.google.com/search?q=gatos');
  await page.waitForTimeout(700);

  const visible = (id) => page.evaluate((i) => {
    const el = document.getElementById(i);
    return !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
  }, id);
  const hiddenType = (id) => page.evaluate((i) => {
    for (let el = document.getElementById(i); el; el = el.parentElement) if (el.hasAttribute('data-ari-hidden')) return el.getAttribute('data-ari-hidden');
    return null;
  }, id);
  const expect = async (map, label) => {
    for (const [id, want] of Object.entries(map)) {
      const v = await visible(id);
      assert.strictEqual(v, want, `${label}: #${id} debería estar ${want ? 'visible' : 'oculto'}`);
    }
  };

  // 1) Valores predeterminados
  await expect({ 'b-ai': false, 'tab-ai': false, ad1: false, ad3: false, 'b-pin': true, 'b-paa': true, 'b-org1': true,
    'b-vid': true, 'b-forum': true, 'b-shop': true, kp: true, 'b-org-videos-title': true }, 'predeterminado');
  assert.strictEqual(await hiddenType('b-ai'), 'aiOverview');
  assert.strictEqual(await page.evaluate(() => document.getElementById('tab-ai').closest('[role=listitem]').getAttribute('data-ari-hidden')), 'aiMode');
  assert.strictEqual(await page.evaluate(() => document.querySelector('button[aria-label="Modo IA"]').getAttribute('data-ari-hidden')), 'aiMode');
  assert.ok(await visible('tads') === false);
  const notice = () => page.evaluate(() => !!document.querySelector('[data-ari-notice]'));
  assert.ok(await notice(), 'aviso visible');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '1-default.png'), fullPage: true });

  // 2) Activar todo con la página abierta (sin recargar)
  await setSync({ settings: { enabled: true, hideAiOverview: true, hideAiMode: true, hideAds: true, hideShopping: true,
    hidePeopleAlsoAsk: true, hideVideos: true, hideForums: true, showPageNotice: true, webOnly: false, beforeDateEnabled: false, beforeDate: '2023-01-01' } });
  await page.waitForTimeout(300);
  await expect({ 'b-paa': false, 'b-vid': false, 'b-forum': false, 'b-shop': false, 'b-org1': true, kp: true,
    'b-org-videos-title': true, 'b-pin': true, 'b-org2': true }, 'todo activado');

  // 3) Sitios bloqueados con subdominios + contenido tardío
  await setSync({ blockedSites: ['pinterest.com'] });
  await page.waitForTimeout(300);
  await expect({ 'b-pin': false, 'b-pin2': false, 'b-late-pin': false, 'b-org2': true, 'b-late-org': true, 'b-org1': true }, 'bloqueados');
  assert.strictEqual(await hiddenType('b-pin2'), 'blockedSites');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '2-all.png'), fullPage: true });

  // 3b) Bloques de imágenes
  assert.strictEqual(await visible('b-img'), true, 'imágenes visibles con la opción apagada');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideImages = true; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(300);
  assert.strictEqual(await visible('b-img'), false, 'bloque de imágenes oculto');
  assert.strictEqual(await hiddenType('b-img'), 'images');
  assert.strictEqual(await visible('kp'), true, 'la ficha de la derecha no se oculta por su sección «Imágenes»');
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('#hdtb a')].find((a) => a.textContent === 'Imágenes').getClientRects().length > 0), true, 'la pestaña «Imágenes» sigue visible');
  assert.strictEqual(await visible('b-org1'), true, 'resultado normal visible');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideImages = false; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(300);
  assert.strictEqual(await visible('b-img'), true, 'imágenes vuelven a verse');

  // 4) "Mostrar" temporalmente
  await page.evaluate(() => document.documentElement.setAttribute('data-ari-reveal', ''));
  await expect({ 'b-ai': true, 'b-paa': true, ad1: true }, 'mostrar');
  await page.evaluate(() => document.documentElement.removeAttribute('data-ari-reveal'));

  // 5) Desactivar el aviso
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.showPageNotice = false; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(200);
  assert.ok(!(await notice()), 'aviso desactivado');

  // 6) Pausa
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.enabled = false; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(200);
  await expect({ 'b-ai': true, 'tab-ai': true, ad1: true, 'b-paa': true, 'b-pin': true }, 'pausa');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.enabled = true; settings.showPageNotice = true; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(200);
  await expect({ 'b-ai': false, ad1: false }, 'reanudar');

  // 7) Inglés + streaming
  await setSync({ blockedSites: [] });
  const en = await context.newPage();
  await en.goto('https://www.google.co.uk/search?q=cats');
  await en.waitForTimeout(500);
  const vis = (p, id) => p.evaluate((i) => { const el = document.getElementById(i); return !!el && el.getClientRects().length > 0; }, id);
  assert.strictEqual(await vis(en, 'e-ai'), false, 'en: AI Overview');
  assert.strictEqual(await vis(en, 'e-paa'), false, 'en: PAA');
  assert.strictEqual(await vis(en, 'e-sp'), false, 'en: sponsored');
  assert.strictEqual(await vis(en, 'e-forum'), false, 'en: forums');
  assert.strictEqual(await vis(en, 'e-org'), true, 'en: organic');
  assert.strictEqual(await en.evaluate(() => document.querySelector('a[href*="udm=50"]').getClientRects().length), 0, 'en: AI Mode tab');

  // 7b) Diseño nuevo de 2026: resumen de IA a todo el ancho y «Más preguntas» con respuestas de IA escondidas
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hidePeopleAlsoAsk = false; settings.hideShopping = false; await chrome.storage.sync.set({ settings }); });
  await new Promise((r) => setTimeout(r, 200));
  const ar = await context.newPage();
  await ar.goto('https://www.google.com.ar/search?q=fotosintesis');
  await ar.waitForTimeout(400);
  assert.strictEqual(await vis(ar, 'n-ai'), false, '2026: resumen de IA a todo el ancho');
  assert.strictEqual(await vis(ar, 'n-paa'), true, '2026: «Más preguntas» visible con la opción apagada');
  assert.strictEqual(await vis(ar, 'n-org1'), true, '2026: resultado normal visible');
  assert.strictEqual(await vis(ar, 'n-org2'), true, '2026: resultado normal 2 visible');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hidePeopleAlsoAsk = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-paa'), false, '2026: «Más preguntas» oculto con la opción activa');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-paa').getAttribute('data-ari-hidden')), 'peopleAlsoAsk');
  assert.strictEqual(await vis(ar, 'n-org1'), true, '2026: resultado normal sigue visible');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hidePeopleAlsoAsk = false; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-paa'), true, '2026: «Más preguntas» vuelve a verse');
  assert.strictEqual(await vis(ar, 'n-related'), true, '2026: «También se buscó» visible con la opción apagada');
  // Resumen de IA visible + imágenes ocultas: la sección «Imágenes» dentro del resumen no se lo lleva.
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideAiOverview = false; settings.hideImages = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-ai'), true, 'resumen de IA visible aunque tenga una sección «Imágenes»');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideAiOverview = true; settings.hideImages = false; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-ai'), false, 'resumen de IA oculto otra vez');

  // 7b2) Cuadrícula de productos sin título
  assert.strictEqual(await vis(ar, 'n-shop'), true, 'productos visibles con compras apagado');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideShopping = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-shop'), false, 'cuadrícula de productos sin título oculta');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-shop').getAttribute('data-ari-hidden')), 'shopping');
  assert.strictEqual(await vis(ar, 'n-org3'), true, 'resultado normal con precios en el texto sigue visible');
  assert.strictEqual(await vis(ar, 'n-org1'), true, 'resultado normal sigue visible');
  const shopTab = await context.newPage();
  await shopTab.goto('https://www.google.com.ar/search?q=fotosintesis&udm=28');
  await shopTab.waitForTimeout(400);
  assert.strictEqual(await vis(shopTab, 'n-shop'), true, 'en la pestaña Shopping no se ocultan productos');
  assert.strictEqual(await vis(shopTab, 'n-ai'), false, 'en la pestaña Shopping sí se oculta la IA');
  await shopTab.close();
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideShopping = false; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-shop'), true, 'productos vuelven a verse');

  // 7b3) Mapas y lugares + fila de filtros
  assert.strictEqual(await vis(ar, 'n-places'), true, 'lugares visibles con la opción apagada');
  assert.strictEqual(await vis(ar, 'n-chip1'), true, 'filtros visibles con las opciones apagadas');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hidePlaces = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-places'), false, 'bloque «Sitios» oculto');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-places').getAttribute('data-ari-hidden')), 'places');
  assert.strictEqual(await vis(ar, 'n-chip1'), true, 'filtros visibles si compras sigue visible');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideShopping = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-chips'), false, 'fila de filtros oculta completa con compras + lugares');
  assert.strictEqual(await ar.evaluate(() => [...document.querySelectorAll('#hdtb a')].some((a) => a.textContent === 'Todo' && a.getClientRects().length > 0)), true, 'las pestañas siguen visibles');
  assert.strictEqual(await vis(ar, 'n-org1'), true, 'resultado normal visible');
  assert.strictEqual(await vis(ar, 'n-org2'), true, 'resultado normal 2 visible');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideShopping = false; settings.hidePlaces = false; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-places'), true, 'lugares vuelven a verse');
  assert.strictEqual(await vis(ar, 'n-chip1'), true, 'filtros vuelven a verse');

  // 7c) «También se buscó»
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideRelatedSearches = true; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-related'), false, '«También se buscó» oculto');
  assert.strictEqual(await vis(ar, 'n-next'), true, 'la paginación «Siguiente» sigue visible');
  assert.strictEqual(await vis(ar, 'n-inline'), false, '«La gente también busca» dentro del resultado oculto');
  assert.strictEqual(await vis(ar, 'n-org2-title'), true, 'el resultado con sugerencias sigue visible');
  assert.strictEqual(await visible('b-related'), false, '«También se buscó» oculto en la otra página');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-related').getAttribute('data-ari-hidden')), 'relatedSearches');
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.hideRelatedSearches = false; await chrome.storage.sync.set({ settings }); });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-related'), true, '«También se buscó» vuelve a verse');

  // 7d) Modo investigación: solo resultados de fuentes confiables
  const setResearch = (patch) => sw.evaluate(async (p) => {
    const data = await chrome.storage.sync.get('settings');
    const next = { settings: Object.assign({}, data.settings, p.settings || {}) };
    if (p.researchCustom) next.researchCustom = p.researchCustom;
    if (p.researchDisabled) next.researchDisabled = p.researchDisabled;
    await chrome.storage.sync.set(next);
  }, patch);
  await setResearch({ settings: { researchMode: true }, researchCustom: [], researchDisabled: [] });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-org1'), true, 'investigación: Wikipedia (fuente oficial) visible');
  assert.strictEqual(await vis(ar, 'n-org2'), true, 'investigación: National Geographic (fuente oficial) visible');
  assert.strictEqual(await vis(ar, 'n-org3'), false, 'investigación: Walmart (fuera de las fuentes) oculto');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-org3').getAttribute('data-ari-hidden')), 'research');
  // El modo investigación oculta también todos los recuadros, sin cambiar las opciones de la persona.
  for (const id of ['n-paa', 'n-related', 'n-places', 'n-shop', 'n-chips', 'n-ai']) {
    assert.strictEqual(await vis(ar, id), false, `investigación: oculta el recuadro #${id}`);
  }
  const kept = await sw.evaluate(async () => (await chrome.storage.sync.get('settings')).settings);
  assert.strictEqual(kept.hidePeopleAlsoAsk, false, 'investigación: no cambia las opciones guardadas');
  assert.strictEqual(await vis(ar, 'n-nocite'), false, 'investigación: sin dirección visible (y otros sí la tienen) → oculto');
  assert.strictEqual(await vis(ar, 'n-pin'), false, 'investigación: enlace cifrado de Pinterest (cite) oculto');
  // Recuadro de pocos resultados (sombra cerrada: se lee por el árbol de accesibilidad)
  const cardInfo = async (pg) => {
    const cdp = await pg.context().newCDPSession(pg);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    await cdp.detach();
    const name = (n) => (n.name && n.name.value) || '';
    const url = (n) => { const p = (n.properties || []).find((x) => x.name === 'url'); return p ? p.value.value : ''; };
    return {
      headings: nodes.filter((n) => n.role && n.role.value === 'heading').map(name),
      links: nodes.filter((n) => n.role && n.role.value === 'link').map((n) => ({ name: name(n), url: url(n) })),
      texts: nodes.filter((n) => n.role && n.role.value === 'StaticText').map(name),
      host: await pg.evaluate(() => { const h = document.querySelector('[data-ari-card]'); return h ? (h.previousElementSibling && h.previousElementSibling.id === 'rso' ? 'after' : h.nextElementSibling && h.nextElementSibling.id === 'rso' ? 'before' : 'other') : null; })
    };
  };
  let card = await cardInfo(ar);
  assert.strictEqual(card.host, 'after', 'recuadro: aparece después de los resultados');
  assert.ok(card.headings.some((h) => /\b2\b/.test(h)), 'recuadro: dice cuántos quedan: ' + card.headings);
  assert.ok(card.links.some((l) => /[?&]start=10\b/.test(l.url) && /2/.test(l.name)), 'recuadro: botón a la página 2');
  const mainLink = card.links.find((l) => decodeURIComponent(l.url.replace(/\+/g, ' ')).includes('fotosintesis (site:wikipedia.org OR site:britannica.com OR site:scielo.org'));
  assert.ok(mainLink, 'recuadro: fuentes principales en español: ' + JSON.stringify(card.links));
  assert.ok(!/[?&]start=/.test(mainLink.url), 'recuadro: la búsqueda con site: empieza en la página 1');
  assert.ok(card.links.some((l) => l.url.startsWith('https://scholar.google.com/scholar?q=fotosintesis')), 'recuadro: enlace a Google Académico');
  // Búsqueda con «site:» → recordatorio arriba y botón para volver
  const siteTab = await context.newPage();
  await siteTab.goto(mainLink.url);
  await siteTab.waitForTimeout(400);
  card = await cardInfo(siteTab);
  assert.strictEqual(card.host, 'before', 'recuadro site: arriba de los resultados');
  const back = card.links.find((l) => /[?&]q=fotosintesis(&|$)/.test(l.url));
  assert.ok(back, 'recuadro site: botón para volver a la búsqueda normal: ' + JSON.stringify(card.links));
  await siteTab.close();
  // Fuente propia
  await setResearch({ researchCustom: ['walmart.com.mx'] });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-org3'), true, 'investigación: fuente propia visible');
  assert.strictEqual(await ar.evaluate(() => !!document.querySelector('[data-ari-card]')), true, 'recuadro: sigue con 3 resultados');
  // Desactivar una oficial (y sus subdominios)
  await setResearch({ researchCustom: [], researchDisabled: ['wikipedia.org'] });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-org1'), false, 'investigación: es.wikipedia.org oculto al desactivar wikipedia.org');
  assert.strictEqual(await vis(ar, 'n-org2'), true, 'investigación: las demás oficiales siguen');
  // Sitios bloqueados con enlaces cifrados de Google («/goto?url=…»)
  await setResearch({ settings: { researchMode: false }, researchDisabled: [] });
  await sw.evaluate(() => chrome.storage.sync.set({ blockedSites: ['pinterest.com'] }));
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-pin'), false, 'bloqueados: Pinterest con enlace cifrado oculto');
  assert.strictEqual(await ar.evaluate(() => document.getElementById('n-pin').getAttribute('data-ari-hidden')), 'blockedSites');
  assert.strictEqual(await vis(ar, 'n-org1'), true, 'bloqueados: Wikipedia con enlace cifrado visible');
  await sw.evaluate(() => chrome.storage.sync.set({ blockedSites: [] }));
  await ar.waitForTimeout(200);
  // Apagar el modo
  await setResearch({ settings: { researchMode: false }, researchDisabled: [] });
  await ar.waitForTimeout(300);
  assert.strictEqual(await vis(ar, 'n-org3'), true, 'investigación apagada: todo visible');
  assert.strictEqual(await ar.evaluate(() => !!document.querySelector('[data-ari-card]')), false, 'recuadro: desaparece al apagar el modo');
  assert.strictEqual(await vis(ar, 'n-paa'), true, 'investigación apagada: «Más preguntas» vuelve según tus opciones');
  assert.strictEqual(await vis(ar, 'n-nocite'), true, 'investigación apagada: resultado sin dirección visible');
  assert.strictEqual(await vis(ar, 'n-org1'), true, 'investigación apagada: Wikipedia visible');
  // Protección: si no se puede leer el sitio de ningún resultado, no se oculta nada.
  await setResearch({ settings: { researchMode: true } });
  const blank = await context.newPage();
  await blank.goto('https://www.google.cl/search?q=prueba');
  await blank.waitForTimeout(400);
  for (const id of ['s-1', 's-2', 's-3']) assert.strictEqual(await vis(blank, id), true, `investigación: sin direcciones legibles no oculta #${id}`);
  await blank.close();
  // En la pestaña Shopping no se aplica
  await setResearch({ settings: { researchMode: true } });
  const shop2 = await context.newPage();
  await shop2.goto('https://www.google.com.ar/search?q=fotosintesis&udm=28');
  await shop2.waitForTimeout(400);
  assert.strictEqual(await vis(shop2, 'n-org3'), true, 'investigación: no se aplica en la pestaña Shopping');
  await shop2.close();
  await setResearch({ settings: { researchMode: false } });
  await ar.waitForTimeout(200);

  // 7e) Modo enfoque
  const setSettings = (patch) => sw.evaluate(async (p) => {
    const { settings } = await chrome.storage.sync.get('settings');
    await chrome.storage.sync.set({ settings: Object.assign({}, settings, p) });
  }, patch);
  const focus = await context.newPage();
  await focus.goto('https://www.google.es/search?q=tacos');
  await focus.waitForTimeout(300);
  assert.strictEqual(await focus.evaluate(() => document.documentElement.hasAttribute('data-ari-focus')), false, 'enfoque: apagado de inicio');
  assert.strictEqual(await vis(focus, 'rhs'), true, 'enfoque apagado: columna derecha visible');
  await setSettings({ hideRelatedSearches: false });
  await focus.waitForTimeout(300);
  assert.strictEqual(await vis(focus, 'b-related'), true, 'enfoque apagado: «También se buscó» visible si no está marcado');
  await setSettings({ focusMode: true, focusTextSize: 'large', focusDyslexicFont: true });
  await focus.waitForTimeout(400);
  assert.strictEqual(await vis(focus, 'b-related'), false, 'enfoque: oculta «También se buscó» aunque no esté marcado');
  const f = await focus.evaluate(async () => {
    await document.fonts.ready;
    const rso = document.getElementById('rso');
    const titles = [...rso.querySelectorAll('a[href] h3')].filter((h) => !h.closest('[data-ari-hidden]') && h.getClientRects().length).map((h) => h.textContent.trim());
    const list = document.querySelector('[data-ari-focus-list]');
    return {
      attr: document.documentElement.getAttribute('data-ari-focus'),
      dys: document.documentElement.hasAttribute('data-ari-dyslexic'),
      listBeforeRso: !!list && list.nextElementSibling === rso,
      rsoHidden: getComputedStyle(rso).visibility === 'hidden' && rso.getBoundingClientRect().height === 0,
      titles,
      zoom: getComputedStyle(document.getElementById('center_col')).zoom,
      loaded: document.fonts.check('16px "ARI OpenDyslexic"') && [...document.fonts].some((x) => x.family.includes('OpenDyslexic') && x.status === 'loaded')
    };
  });
  assert.strictEqual(f.attr, 'large', 'enfoque: tamaño grande');
  assert.strictEqual(f.dys, true, 'enfoque: letra para dislexia');
  assert.ok(f.listBeforeRso && f.rsoHidden, 'enfoque: lista limpia en lugar de la de Google: ' + JSON.stringify(f));
  let fl = await cardInfo(focus);
  const listed = fl.links.filter((l) => f.titles.includes(l.name) && !/\/search\?/.test(l.url)).map((l) => l.name);
  assert.deepStrictEqual(listed, f.titles, 'enfoque: la lista trae los mismos resultados, en orden: ' + JSON.stringify(fl.links));
  assert.ok(fl.links.some((l) => l.name === f.titles[0] && /^https?:/.test(l.url)), 'enfoque: los títulos son links de verdad');
  assert.ok(fl.texts.some((t) => t.includes('para comunicarse y también para calmarse')), 'enfoque: un resultado traducido por Google conserva su descripción: ' + JSON.stringify(fl.texts));
  assert.strictEqual(String(f.zoom), '1.15', 'enfoque: columna agrandada');
  assert.ok(f.loaded, 'enfoque: OpenDyslexic cargada desde la extensión');
  assert.strictEqual(await vis(focus, 'rhs'), false, 'enfoque: sin columna derecha');
  // La letra se puede apagar sin salir del modo enfoque
  await setSettings({ focusDyslexicFont: false });
  await focus.waitForTimeout(300);
  assert.strictEqual(await focus.evaluate(() => document.documentElement.hasAttribute('data-ari-dyslexic')), false, 'enfoque: letra para dislexia apagada');
  assert.strictEqual(await focus.evaluate(() => !!document.querySelector('[data-ari-focus-list]')), true, 'enfoque: la lista sigue sin la letra para dislexia');
  // Con el modo investigación: la lista solo trae tus fuentes y el recuadro sigue apareciendo
  await setResearch({ settings: { researchMode: true } });
  const both = await context.newPage();
  await both.goto('https://www.google.com.ar/search?q=fotosintesis');
  await both.waitForTimeout(500);
  fl = await cardInfo(both);
  const names = fl.links.map((l) => l.name);
  assert.ok(names.includes('Fotosíntesis - Wikipedia') && names.includes('Fotosíntesis | National Geographic'), 'enfoque + investigación: tus fuentes en la lista: ' + names);
  assert.ok(!names.some((n) => /Walmart|Clorofila/.test(n)), 'enfoque + investigación: sin resultados ocultos ni guardados sin mostrar: ' + names);
  assert.ok(fl.headings.some((h) => /\b2\b/.test(h)), 'enfoque + investigación: el recuadro cuenta 2: ' + fl.headings);
  const texts = await (async () => {
    const cdp = await both.context().newCDPSession(both);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    await cdp.detach();
    return nodes.filter((n) => n.role && n.role.value === 'StaticText').map((n) => (n.name && n.name.value) || '');
  })();
  assert.ok(texts.some((t) => t.startsWith('12 mar 2024 — La fotosíntesis es el proceso')), 'enfoque: la lista trae el texto del resultado');
  assert.ok(texts.includes('National Geographic'), 'enfoque: la lista trae el nombre del sitio');
  assert.ok(!names.includes('Qué es la clorofila'), 'enfoque: la lista no trae los botones de subtemas: ' + names);
  await both.close();
  await setResearch({ settings: { researchMode: false } });
  // Apagar el modo
  await setSettings({ focusMode: false, focusTextSize: 'normal' });
  await focus.waitForTimeout(300);
  assert.strictEqual(await focus.evaluate(() => !!document.querySelector('[data-ari-focus-list]') || document.documentElement.hasAttribute('data-ari-focuslist')), false, 'enfoque apagado: sin lista');
  assert.strictEqual(await focus.evaluate(() => getComputedStyle(document.getElementById('rso')).visibility), 'visible', 'enfoque apagado: vuelve la lista de Google');
  assert.strictEqual(await vis(focus, 'rhs'), true, 'enfoque apagado: vuelve la columna derecha');
  assert.strictEqual(await vis(focus, 'b-related'), true, 'enfoque apagado: vuelve «También se buscó» (la opción sigue desmarcada)');
  await focus.close();

  // 8) Contador local
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(2500);
  const { stats } = await getLocal();
  assert.ok(stats.total > 0 && stats.byType.aiOverview >= 1 && stats.byType.blockedSites >= 2, 'contador: ' + JSON.stringify(stats));

  // 9) Solo Web (declarativeNetRequest)
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.webOnly = true; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(400);
  const rules = await sw.evaluate(() => chrome.declarativeNetRequest.getDynamicRules());
  assert.ok(rules.length >= 4, 'reglas dinámicas creadas');
  requested.length = 0;
  await page.goto('https://www.google.com.mx/search?q=tacos');
  const finalUrl = page.url();
  console.log('   Solo Web →', finalUrl);
  await page.goto('https://www.google.com.mx/search?q=tacos&udm=2');
  console.log('   Imágenes →', page.url());
  await sw.evaluate(async () => { const { settings } = await chrome.storage.sync.get('settings'); settings.webOnly = false; await chrome.storage.sync.set({ settings }); });
  await page.waitForTimeout(300);
  assert.strictEqual((await sw.evaluate(() => chrome.declarativeNetRequest.getDynamicRules())).length, 0, 'reglas eliminadas');

  // 10) Popup y opciones cargan sin errores
  const errors = [];
  for (const p of ['popup/popup.html', 'options/options.html']) {
    const ui = await context.newPage();
    ui.on('pageerror', (e) => errors.push(p + ': ' + e.message));
    await ui.goto(`chrome-extension://${extId}/${p}`);
    await ui.waitForTimeout(300);
    if (p.startsWith('popup')) {
      await ui.setViewportSize({ width: 400, height: 700 });
      const h = await ui.evaluate(() => Math.ceil(document.querySelector('main').getBoundingClientRect().bottom));
      assert.ok(h <= 590, 'popup: cabe sin deslizar (Chrome corta en 600 px): ' + h);
      assert.ok(await ui.evaluate(() => document.getElementById('moreOptionsDesc').textContent.length > 10), 'popup: «Más opciones para ocultar» dice qué hay dentro');
    }
    if (p.startsWith('options')) {
      const href = await ui.getAttribute('#reportLink', 'href');
      assert.strictEqual(await ui.getAttribute('#faqLink', 'href'), 'https://clarionida.com/buscar-sin-ia/en/#faq', 'link a las preguntas frecuentes en el idioma de la interfaz');
      assert.ok(href.startsWith('https://github.com/clarionida/buscar-sin-ia/issues/new?template=problema.yml') && href.includes('version=' + require('../manifest.json').version), 'link de reportes: ' + href);
    }
    if (SHOTS) {
      await ui.setViewportSize(p.startsWith('popup') ? { width: 340, height: 520 } : { width: 900, height: 1400 });
      await ui.screenshot({ path: path.join(SHOTS, p.split('/')[0] + '.png'), fullPage: true });
    }
  }
  assert.deepStrictEqual(errors, []);

  console.log('E2E: todas las pruebas pasaron', JSON.stringify(stats));
  await context.close();
})().catch((e) => { console.error(e); process.exit(1); });
