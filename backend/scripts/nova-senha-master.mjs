#!/usr/bin/env node
// Cria uma senha nova para um MASTER que perdeu o acesso (a senha antiga não pode ser lida: o banco só guarda o hash).
//
//   node scripts/nova-senha-master.mjs
//
// Pergunta o e-mail e a senha nova (que não aparece na tela) e mostra um SQL só com o hash, para rodar no
// SQL Editor do Supabase. Não conecta em banco nenhum e não grava nada.
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

const bcrypt = createRequire(import.meta.url)('bcryptjs');
let hidden = false;
const out = new Writable({ write(chunk, _enc, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
async function ask(text, secret = false) {
  process.stdout.write(text);
  hidden = secret;
  const { value = '' } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  return value;
}
const fail = (m) => { console.error(`\n✘ ${m}`); process.exit(1); };

const email = (await ask('E-mail do MASTER: ')).trim().toLowerCase();
if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) fail('E-mail inválido.');
const password = await ask('Senha nova (não aparece ao digitar): ', true);
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || /troque/i.test(password)) fail('Use 8 ou mais caracteres, com letras e números.');
if (Buffer.byteLength(password) > 72) fail('Use no máximo 72 caracteres.');
if ((await ask('Repita a senha nova: ', true)) !== password) fail('As senhas não são iguais.');
rl.close();

const hash = await bcrypt.hash(password, 11);
console.log(`
Cole no SQL Editor do Supabase e execute. O resultado precisa mostrar 1 linha, com o seu e-mail:

with m as (
  update users set password_hash = '${hash}'
  where email = '${email}' and platform_role = 'MASTER_FOLKS' and deleted_at is null
  returning id, email
), s as (
  update refresh_tokens set revoked_at = now() where user_id in (select id from m) and revoked_at is null
)
select email from m;
`);
