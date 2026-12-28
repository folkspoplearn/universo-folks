/**
 * Prepara as imagens das atividades de Para a vida (cenas e simuladores) para a API servir (ADR 0021):
 * conteudo/vida/midia/*.json -> backend/midia/{scenes,simulators}/<id>.gz
 * Roda no build. Recusa figura com código ou endereço externo, porque ela é desenhada na tela do aluno.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const from = join(here, '../../conteudo/vida/midia');
const to = join(here, '../midia');
const ID = /^[A-Za-z0-9_]{1,60}$/;
const TAGS = new Set(['svg', 'g', 'defs', 'path', 'circle', 'ellipse', 'rect', 'line', 'polygon', 'polyline', 'text', 'tspan', 'stop', 'lineargradient', 'radialgradient', 'clippath', 'mask', 'pattern', 'use', 'symbol', 'title',
  'filter', 'fegaussianblur', 'feturbulence', 'fecolormatrix', 'animate', 'animatetransform', 'animatemotion', 'div', 'span', 'b', 'i', 'small', 'p', 'br']);
/** O que há de errado na figura, ou null. */
export function unsafe(html) {
  for (const [, tag] of html.matchAll(/<\/?\s*([a-zA-Z][\w:-]*)/g)) if (!TAGS.has(tag.toLowerCase())) return `<${tag}>`;
  const attr = html.match(/[\s"'/]on[a-z]+\s*=|javascript:|@import|expression\(/i);
  if (attr) return attr[0].trim();
  // só referência interna: url(#id), href="#id"
  const link = html.match(/url\(\s*(?!["']?#)[^)]*\)|(?:href|src)\s*=\s*["']?(?!#)[^"'\s>]+/i);
  return link ? link[0].slice(0, 60) : null;
}

function run() {
  const problems = [];
  const count = { scenes: 0, simulators: 0 };
  rmSync(to, { recursive: true, force: true });
  for (const [kind, prefix] of [['scenes', 'cenas-'], ['simulators', 'simuladores-']]) {
    mkdirSync(join(to, kind), { recursive: true });
    const seen = new Set();
    for (const file of readdirSync(from).filter((f) => f.startsWith(prefix) && f.endsWith('.json'))) {
      for (const [id, value] of Object.entries(JSON.parse(readFileSync(join(from, file), 'utf8')))) {
        const figures = kind === 'scenes' ? [value] : Object.values(value.frames).map((f) => f.html ?? '');
        const bad = !ID.test(id) ? 'nome inválido' : seen.has(id) ? 'nome repetido' : figures.map(unsafe).find(Boolean);
        if (bad) { problems.push(`${file} › ${id}: ${bad}`); continue; }
        seen.add(id);
        writeFileSync(join(to, kind, `${id}.gz`), gzipSync(JSON.stringify(value)));
        count[kind]++;
      }
    }
  }
  if (problems.length) { console.error(`Imagens das aulas recusadas:\n  - ${problems.join('\n  - ')}`); process.exit(1); }
  console.log(`Imagens das aulas prontas: ${count.scenes} cenas e ${count.simulators} simuladores.`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) run();
