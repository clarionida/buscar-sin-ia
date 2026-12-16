// Convierte sources/fuentes-confiables.goggle en src/sources.js (la lista oficial
// del «modo investigación» que va dentro de la extensión).
//   node tools/build-sources.mjs
// Formato del .goggle (compatible con Brave Search):
//   ! ---- Nombre en español | English name | Nome em português ----
//   $boost,site=dominio.com
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const text = readFileSync(join(ROOT, 'sources', 'fuentes-confiables.goggle'), 'utf8');

const groups = [];
const seen = new Map();
let current = null;
const problems = [];
const DOMAIN = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

for (const [i, raw] of text.split('\n').entries()) {
  const line = raw.trim();
  const head = line.match(/^! ---- (.+?) ----$/);
  if (head) {
    const [es, en, pt] = head[1].split('|').map((s) => s.trim());
    current = { name: { es, en: en || es, pt: pt || es }, domains: [] };
    groups.push(current);
    continue;
  }
  const rule = line.match(/^\$boost,site=(\S+)$/);
  if (!rule) continue;
  const domain = rule[1].toLowerCase().replace(/^www\./, '');
  if (!current) { problems.push(`línea ${i + 1}: ${domain} está antes del primer grupo`); continue; }
  if (!DOMAIN.test(domain)) { problems.push(`línea ${i + 1}: «${domain}» no parece un dominio`); continue; }
  if (seen.has(domain)) { problems.push(`línea ${i + 1}: ${domain} repetido (ya está en «${seen.get(domain)}»)`); continue; }
  seen.set(domain, current.name.es);
  current.domains.push(domain);
}
if (problems.length) {
  console.error('Problemas en el .goggle:\n - ' + problems.join('\n - '));
  process.exit(1);
}
const total = groups.reduce((n, g) => n + g.domains.length, 0);
const data = { total, groups: groups.filter((g) => g.domains.length) };

writeFileSync(join(ROOT, 'src', 'sources.js'), `/*
 * Buscar sin IA · Lista oficial de fuentes del «modo investigación».
 * ARCHIVO GENERADO: no lo edites a mano. Edita sources/fuentes-confiables.goggle
 * y ejecuta «node tools/build-sources.mjs».
 * Un dominio incluye todos sus subdominios (wikipedia.org → es.wikipedia.org).
 */
(function (root) {
  'use strict';
  root.ARI_SOURCES = Object.freeze(${JSON.stringify(data, null, 2).replace(/\n/g, '\n  ')});
})(globalThis);
`);
console.log(`src/sources.js: ${total} fuentes en ${data.groups.length} grupos`);
