// e2e: importação presa em "gravando" (a função morreu no meio) se solta sozinha e pode ser gravada de novo.
//   API num banco DE TESTE; SQL=<comando que recebe um SQL como último argumento, no mesmo banco>
//   SQL="docker exec backend-postgres-1 psql -U folks -d universo_folks_test_x -c" node test/e2e/importacao-interrompida.mjs
import { execFileSync } from 'node:child_process';
const API = process.env.API_URL ?? 'http://localhost:3011/api';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 200) : ''}`); if (!c) fails++; };
const call = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
};
const [cmd, ...args] = process.env.SQL.split(' ');
const sql = (q) => execFileSync(cmd, [...args, q]);
const M = (await call('POST', '/auth/login', null, { email: process.env.MASTER_EMAIL ?? 'master@folks.com.br', password: process.env.MASTER_PASSWORD ?? 'TroqueEssaSenha123' })).body.accessToken;
const slug = `presa-${RUN}`;
const up = (await call('POST', '/master/content/imports', M, { content: { schemaVersion: 'folks.content/v1', planets: [{ key: slug, slug, name: `Presa ${RUN}`, category: 'para-a-vida', accessTier: 'FREE', courses: [{ key: `${slug}.c`, slug: 'curso', title: 'Curso', hasCertificate: false, units: [{ title: 'U1', lessons: [{ type: 'LESSON', title: 'Aula', slides: [{ heading: 'Oi', text: 'Olá' }] }] }] }] }] } })).body;
const age = (min) => sql(`update content_imports set status='APPLYING', updated_at = (now() at time zone 'utc') - interval '${min} minutes' where id='${up.id}'`);
age(1);
ok((await call('GET', `/master/content/imports/${up.id}`, M)).body.status === 'APPLYING', 'gravando há 1 minuto: continua gravando');
ok((await call('POST', `/master/content/imports/${up.id}/apply`, M, {})).status === 409, 'e não deixa gravar em dobro');
age(10);
ok((await call('GET', '/master/content/imports', M)).body.items.find((i) => i.id === up.id)?.status === 'FAILED', 'parada há 10 minutos: a lista mostra que falhou');
const d = (await call('GET', `/master/content/imports/${up.id}`, M)).body;
ok(d.status === 'FAILED' && /interrompida/.test(d.result?.error ?? ''), 'o detalhe explica a interrupção', d.result?.error);
ok((await call('POST', `/master/content/imports/${up.id}/apply`, M, {})).body.status === 'APPLIED', 'grava de novo e completa');
console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
