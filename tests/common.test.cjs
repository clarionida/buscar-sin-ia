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
console.log('common: todas las pruebas pasaron');
