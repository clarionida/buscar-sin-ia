// node tests/common.test.cjs
const assert = require('assert');
require('../src/config.js');
require('../src/common.js');
const U = globalThis.ARI;
const cases = {
  'pinterest.com': 'pinterest.com',
  '  HTTPS://www.Pinterest.com/pin/123?x=1 ': 'pinterest.com',
  'http://es.pinterest.com:8080/': 'es.pinterest.com',
  '*.reddit.com': 'reddit.com',
  'www.quora.com/': 'quora.com',
  '//medium.com/@user': 'medium.com',
  'ñandú.com': 'xn--and-6ma2c.com',
  'pinterest .com': 'pinterest.com',
  'user:pw@site.org/x': 'site.org',
  'localhost': null, '': null, 'http://': null, '1.2.3.4': null, 'foo..com': null, 'a_b.com': null, 'xyz': null
};
for (const [input, expected] of Object.entries(cases)) assert.strictEqual(U.normalizeDomain(input), expected, input);
assert.ok(U.hostMatches('es.pinterest.com', ['pinterest.com']));
assert.ok(U.hostMatches('pinterest.com', ['pinterest.com']));
assert.ok(!U.hostMatches('notpinterest.com', ['pinterest.com']));
assert.ok(!U.hostMatches('pinterest.com.mx', ['pinterest.com']));
assert.deepStrictEqual(U.sanitizeSites(['a.com', 'A.com', 'bad', 'b.org']), ['a.com', 'b.org']);
assert.strictEqual(U.sanitizeSettings({ focusTextSize: 'gigante' }).focusTextSize, 'large', 'tamaño de enfoque inválido → el predeterminado (grande)');
assert.strictEqual(U.sanitizeSettings({ focusTextSize: 'xlarge' }).focusTextSize, 'xlarge');
assert.strictEqual(U.sanitizeSettings({}).focusMode, false, 'enfoque apagado de inicio');
const s = U.sanitizeSettings({ hideAds: 'yes', webOnly: true, beforeDate: '2023-02-30', extra: 1 });
assert.strictEqual(s.hideAds, true); assert.strictEqual(s.webOnly, true);
assert.strictEqual(s.beforeDate, '2023-01-01'); assert.ok(!('extra' in s));
assert.strictEqual(U.sanitizeBeforeDate('1990-01-01'), '1998-09-04');
assert.strictEqual(U.normalizeLabel('  Resumen de IA · '), 'resumen de ia');
assert.strictEqual(U.normalizeLabel('AI Overview…'), 'ai overview');
require('../src/sources.js');
const off = U.officialSources();
assert.ok(off.length > 400 && off.includes('rae.es') && off.includes('merriam-webster.com') && off.includes('priberam.org'), 'lista oficial');
assert.strictEqual(new Set(off).size, off.length, 'sin duplicados');
let idx = U.sourceIndex({ researchDisabled: [], researchCustom: [] });
assert.ok(U.isSourceAllowed('dle.rae.es', idx));
assert.ok(U.isSourceAllowed('www.fundeu.es', idx));
assert.ok(!U.isSourceAllowed('pinterest.com', idx));
assert.ok(!U.isSourceAllowed('rae.es.evil.com', idx));
assert.ok(!U.isSourceAllowed('notrae.es', idx));
idx = U.sourceIndex({ researchDisabled: ['wikipedia.org'], researchCustom: ['miblog.com'] });
assert.ok(!U.isSourceAllowed('es.wikipedia.org', idx), 'desactivar el padre desactiva subdominios');
assert.ok(U.isSourceAllowed('blog.miblog.com', idx), 'fuente propia con subdominio');
assert.ok(U.hostInSet('a.b.rae.es', new Set(['rae.es'])) && !U.hostInSet('evil.es', new Set(['es'])), 'el TLD solo nunca cuenta');
// Avisos del popup: donación cada 3 meses solo si se sigue usando; reseña al mes, 6 meses y 1 año.
{
  const DAY = 86400000;
  const t0 = Date.UTC(2027, 0, 1);
  const base = { donationPromptDismissed: false, donationNextAt: 0, donationBaseline: 0, reviewPromptDismissed: false, reviewStage: 0 };
  assert.strictEqual(U.donationDue(base, 199, t0), false, 'donación: no antes de 200');
  assert.strictEqual(U.donationDue(base, 200, t0), true, 'donación: la primera vez a los 200');
  let st = Object.assign({}, base, U.donationAnswer('later', 250, t0));
  assert.strictEqual(U.donationDue(st, 900, t0 + 89 * DAY), false, 'donación: «Ahora no» espera 90 días');
  assert.strictEqual(U.donationDue(st, 300, t0 + 91 * DAY), false, 'donación: a los 90 días, pero sin uso (solo 50 más) no sale');
  assert.strictEqual(U.donationDue(st, 450, t0 + 91 * DAY), true, 'donación: a los 90 días y con 200 más, sale');
  st = Object.assign({}, base, U.donationAnswer('support', 450, t0));
  assert.strictEqual(U.donationDue(st, 5000, t0 + 364 * DAY), false, 'donación: tras «Apoyar», un año de descanso');
  assert.strictEqual(U.donationDue(st, 5000, t0 + 366 * DAY), true, 'donación: después del año, sí');
  st = Object.assign({}, base, U.donationAnswer('never', 450, t0));
  assert.strictEqual(U.donationDue(st, 99999, t0 + 3000 * DAY), false, 'donación: «No volver a mostrar» es para siempre');

  assert.strictEqual(U.reviewDue(base, 500, t0, t0 + 29 * DAY), false, 'reseña: no antes del mes');
  assert.strictEqual(U.reviewDue(base, 40, t0, t0 + 31 * DAY), false, 'reseña: no con menos de 50 ocultados');
  assert.strictEqual(U.reviewDue(base, 500, t0, t0 + 31 * DAY), true, 'reseña: al mes');
  st = Object.assign({}, base, U.reviewAnswer('later', t0, t0 + 31 * DAY));
  assert.strictEqual(st.reviewStage, 1);
  assert.strictEqual(U.reviewDue(st, 500, t0, t0 + 100 * DAY), false, 'reseña: «Ahora no» espera a los 6 meses');
  assert.strictEqual(U.reviewDue(st, 500, t0, t0 + 181 * DAY), true, 'reseña: a los 6 meses');
  st = Object.assign({}, base, U.reviewAnswer('later', t0, t0 + 200 * DAY));
  assert.strictEqual(st.reviewStage, 2, 'reseña: si abre tarde, salta a la siguiente fecha que no ha llegado');
  assert.strictEqual(U.reviewDue(st, 500, t0, t0 + 366 * DAY), true, 'reseña: al año');
  st = Object.assign({}, base, U.reviewAnswer('later', t0, t0 + 400 * DAY));
  assert.strictEqual(U.reviewDue(st, 500, t0, t0 + 3000 * DAY), false, 'reseña: como mucho tres veces');
  st = Object.assign({}, base, U.reviewAnswer('done', t0, t0 + 31 * DAY));
  assert.strictEqual(U.reviewDue(st, 500, t0, t0 + 400 * DAY), false, 'reseña: «Ya dejé una» o «Dejar una reseña» la apagan');
}

// Modos que ocultan todos los recuadros de Google sin tocar las opciones guardadas
{
  const C = globalThis.ARI_CONFIG;
  const base = Object.assign({}, C.DEFAULT_SETTINGS, { hideRelatedSearches: false, hidePeopleAlsoAsk: false });
  assert.strictEqual(U.enabledTypes(base, []).has('relatedSearches'), false, 'tipos: sin modos respeta la opción desmarcada');
  const foc = U.enabledTypes(Object.assign({}, base, { focusMode: true }), []);
  for (const t of C.FOCUS_HIDES) assert.ok(foc.has(t), 'tipos: el modo enfoque oculta ' + t);
  assert.strictEqual(foc.has('research'), false, 'tipos: el modo enfoque no activa el modo investigación');
  assert.strictEqual(U.enabledTypes(Object.assign({}, base, { focusMode: true, enabled: false }), []).size, 0, 'tipos: con la extensión apagada no oculta nada');
}

console.log('common: todas las pruebas pasaron');
