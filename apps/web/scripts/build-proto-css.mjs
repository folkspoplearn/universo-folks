#!/usr/bin/env node
/**
 * Gera `src/app/estudar/proto.css` a partir do CSS do protótipo do cliente (kit "universo-folks-layout").
 *
 * Uso:  node apps/web/scripts/build-proto-css.mjs <universo-folks.css> [saida.css]
 *
 * O que faz:
 * - prefixa cada seletor com `.uf` (o contêiner da área de estudo), para o CSS não vazar para o painel do MASTER
 *   e da empresa; `:root`, `html`, `body` e `#ui` viram o próprio `.uf` (as variáveis --bg, --amber... ficam nele);
 * - `*` vira `.uf *`; `body.wl x` vira `.uf.wl x`; o canvas `#space` (cena 3D) é descartado;
 * - tira `background` do `.uf` (o fundo é o céu estrelado da web, não um fundo chapado);
 * - `@keyframes` ficam como estão; `@media` têm as regras de dentro prefixadas;
 * - acrescenta um bloco curto de adaptações da web (fonte do next/font, links sem sublinhado);
 * - embrulha tudo em `@layer components`: as utilidades do Tailwind (camada de cima) continuam vencendo onde as
 *   atividades da aula, que usam Tailwind, convivem com as classes do protótipo.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const postcss = require('postcss');

const here = dirname(fileURLToPath(import.meta.url));
const [src, out = resolve(here, '../src/app/estudar/proto.css')] = process.argv.slice(2);
if (!src) {
  console.error('Uso: node build-proto-css.mjs <universo-folks.css> [saida.css]');
  process.exit(1);
}

const ROOT_TOKEN = /^(?::root|html|body|#ui)(?![\w-])/;

function prefix(selector) {
  const s = selector.trim();
  if (!s) return null;
  if (/^#space\b/.test(s)) return null;
  if (s === '*') return '.uf *';
  if (ROOT_TOKEN.test(s)) return s.replace(ROOT_TOKEN, '.uf').replace(/^\.uf\s+(?=\.uf)/, '');
  return `.uf ${s}`;
}

const root = postcss.parse(readFileSync(src, 'utf8'));

root.walkRules((rule) => {
  if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
  const sels = [...new Set(rule.selectors.map(prefix).filter(Boolean))];
  if (!sels.length) { rule.remove(); return; }
  rule.selectors = sels;
  if (sels.length === 1 && sels[0] === '.uf') rule.walkDecls('background', (d) => d.remove());
});

// `*{box-sizing:border-box}` também vale para o próprio .uf
root.walkRules(/^\.uf \*$/, (r) => { r.selectors = ['.uf', '.uf *']; });

// O astronauta da web vem do @folks/shared (astroSvg): SVG sem as classes do protótipo, dentro de um <span class="aw">.
// Cada regra de tamanho/posição que o protótipo dava a `.astro` vale também para `.aw`.
const plainAstro = /\.astro(?![\w[:-])(?!\s+\S)/;
const extra = [];
root.walkRules((rule) => {
  if (rule.parent?.type !== 'root' && rule.parent?.type !== 'atrule') return;
  if (rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
  const sels = rule.selectors.filter((x) => plainAstro.test(x));
  if (!sels.length) return;
  const c = rule.clone({ selectors: sels.map((x) => x.replace(/\.astro(?![\w-])/g, '.aw')) });
  extra.push([rule, c]);
});
for (const [rule, c] of extra) rule.after(c);

const layer = postcss.atRule({ name: 'layer', params: 'components' });
layer.append(root.nodes.map((n) => n.clone()).filter((n) => n.type !== 'comment' || true));
// ajustes da web (o protótipo era uma página única, sem links nem next/font)
layer.append(postcss.parse(`
/* adaptações da web */
.uf{--f:var(--font-jakarta),"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif}
.uf a{text-decoration:none}
.uf button:disabled{cursor:default}
.uf .opt.sel{background:rgba(255,176,32,.15);border-color:var(--amber)}
.uf .aw{display:block;cursor:pointer}
.uf .aw>svg{display:block;width:100%;height:100%;overflow:visible}
.uf .aw[data-mood="idle"]>svg,.uf .aw[data-mood="wave"]>svg{animation:a-float 3.2s ease-in-out infinite}
.uf .aw[data-mood="celebrate"]>svg{animation:a-hop .6s ease-out infinite}
`).nodes);
const header = '/* GERADO por apps/web/scripts/build-proto-css.mjs a partir do CSS do protótipo. Não edite à mão. */\n';
writeFileSync(out, header + postcss.root().append(layer).toString() + '\n');
console.log(`ok: ${out} (${(readFileSync(out).length / 1024).toFixed(0)} KB)`);
