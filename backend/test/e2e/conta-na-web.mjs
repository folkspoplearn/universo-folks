// e2e: contas pela web (rotas de sessão do Next + API): cadastro, esqueci a senha, convite da empresa,
// trocar senha e entrar na empresa pelo código.
//   API num banco DE TESTE, sem RESEND_API_KEY, com PUBLIC_APP_URL=http://localhost:3100 e a saída gravada em arquivo
//   web em http://localhost:3100 (npm run dev -w @folks/web)
//   API_LOG=<arquivo do log da API> node test/e2e/conta-na-web.mjs
import { readFileSync } from 'node:fs';
const API = process.env.API_URL ?? 'http://localhost:3000/api';
const WEB = process.env.WEB_URL ?? 'http://localhost:3100';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 200) : ''}`); if (!c) fails++; };
const call = async (method, url, { token, body, cookie } = {}) => {
  const r = await fetch(url, { method, redirect: 'manual', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j, setCookie: r.headers.get('set-cookie') ?? '' };
};
const bff = (p, body, token) => call('POST', `${WEB}/api/sessao${p}`, { body, token });
const lastLink = async (to, path) => {
  await new Promise((r) => setTimeout(r, 400));
  const line = readFileSync(process.env.API_LOG, 'utf8').split('\n').filter((l) => l.includes(`para=${to} `)).pop() ?? '';
  return line.match(new RegExp(`http\\S+/${path}\\?token=([^\\s&]+)`))?.[1];
};

// ---- páginas dos links existem (já estiveram quebradas: e-mail apontava para 404)
for (const p of ['/entrar', '/esqueci-senha', '/nova-senha?token=abcdefghijk', '/convite?token=abcdefghijk', '/cadastro', '/conta']) {
  const r = await call('GET', WEB + p);
  ok(r.status === 200, `página ${p.split('?')[0]} abre`, r.status);
}

// ---- cadastro
const email = `web-${RUN}@teste.example`;
const base = { name: 'Ana Web', email, password: 'cafe1234', birthDate: '1990-05-10', acceptedTermsVersion: 'teste', acceptedPrivacyVersion: 'teste' };
const reg = await bff('/cadastro', base);
ok(reg.status === 200 && reg.body.context?.mode === 'B2C', 'cadastro pela web entra como aluno', reg.body.context ?? reg.body);
ok(!('refreshToken' in reg.body) && /HttpOnly/i.test(reg.setCookie), 'o refresh fica só no cookie httpOnly');
ok((await bff('/cadastro', base)).status === 409, 'e-mail repetido é recusado');
const child = await bff('/cadastro', { ...base, email: `c-${email}`, birthDate: '2018-01-01' });
ok(child.status === 400 && /responsável/.test(child.body.message), 'menor de 12 sem autorização é recusado', child.body.message);

// ---- esqueci a senha
const ghost = await call('POST', `${API}/auth/password/forgot`, { body: { email: `nao-existe-${RUN}@teste.example` } });
const forgot = await call('POST', `${API}/auth/password/forgot`, { body: { email } });
ok(ghost.status === 200 && JSON.stringify(ghost.body) === JSON.stringify(forgot.body), 'a resposta não revela se o e-mail tem conta');
const reset = await lastLink(email, 'nova-senha');
ok(!!reset, 'o e-mail traz o link /nova-senha da web');
ok((await bff('/nova-senha', { token: reset, password: 'curta' })).status === 400, 'senha fraca é recusada e o link continua valendo');
const done = await bff('/nova-senha', { token: reset, password: 'trem5678' });
ok(done.status === 200 && done.body.user?.email === email, 'senha nova salva e já entra');
ok((await bff('/nova-senha', { token: reset, password: 'outra1234' })).status === 400, 'o link só vale uma vez');
ok((await bff('/entrar', { email, password: 'cafe1234' })).status === 401 && (await bff('/entrar', { email, password: 'trem5678' })).status === 200, 'só a senha nova entra');

// ---- empresa: código e convite
const M = (await call('POST', `${API}/auth/login`, { body: { email: process.env.MASTER_EMAIL ?? 'master@folks.com.br', password: process.env.MASTER_PASSWORD ?? 'TroqueEssaSenha123' } })).body.accessToken;
const adminMail = `adm-${RUN}@teste.example`;
const ten = await call('POST', `${API}/master/tenants`, { token: M, body: { legalName: `Empresa ${RUN}`, tradeName: `Empresa ${RUN}`, settings: { maxCollaborators: 5, maxAdmins: 2 }, admin: { name: 'Admin Convidado', email: adminMail } } });
ok(ten.status === 201, 'MASTER cria a empresa com administrador convidado', ten.body?.message ?? ten.status);
const inv = await lastLink(adminMail, 'convite');
ok(!!inv, 'o convite traz o link /convite da web');
const acc = await bff('/nova-senha', { token: inv, password: 'nuvem4321', displayName: 'Adm' });
ok(acc.status === 200 && acc.body.context?.tenantRole === 'ADMIN_CLIENTE', 'convite aceito: entra no painel da empresa', acc.body.context ?? acc.body);
const code = (await call('GET', `${API}/master/tenants`, { token: M })).body.items?.find((t) => t.tradeName === `Empresa ${RUN}`)?.joinCode;
const me = await bff('/entrar', { email, password: 'trem5678' });
ok((await bff('/empresa', { code: 'NAO-EXISTE-1' }, me.body.accessToken)).status === 404, 'código errado é recusado');
const join = await bff('/empresa', { code }, me.body.accessToken);
ok(join.status === 200 && join.body.context?.tenantRole === 'COLABORADOR_CLIENTE', 'entra na empresa pelo código', join.body.context ?? join.body);

console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
