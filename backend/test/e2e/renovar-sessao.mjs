// e2e: renovar a sessão sem deslogar (recarregar no meio, duas abas) e sem abrir brecha (sair, trocar senha, token velho).
//   API num banco DE TESTE; web em http://localhost:3100 (ou SEM_WEB=1 para testar só a API)
//   node test/e2e/renovar-sessao.mjs      (leva pouco mais de 1 minuto: espera a tolerância de 60 s acabar)
const API = process.env.API_URL ?? 'http://localhost:3000/api';
const WEB = process.env.WEB_URL ?? 'http://localhost:3100';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 160) : ''}`); if (!c) fails++; };
const post = async (url, body, headers = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body ?? {}) });
  return { status: r.status, body: await r.json().catch(() => ({})), setCookie: r.headers.get('set-cookie') ?? '' };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const renew = (refreshToken) => post(`${API}/auth/refresh`, { refreshToken });
const password = 'cafe1234';
const account = async (n) => {
  const email = `sessao-${n}-${RUN}@teste.example`;
  const r = await post(`${API}/auth/register`, { name: 'Ana Sessão', email, password, birthDate: '1990-05-10', acceptedTermsVersion: 'teste', acceptedPrivacyVersion: 'teste' });
  if (r.status !== 201) throw new Error(`cadastro falhou: ${r.status} ${JSON.stringify(r.body)}`);
  return { email, rt: r.body.refreshToken };
};

// ---- a resposta se perdeu: o navegador volta com o token antigo
const a = await account('a');
const started = Date.now();
const lost = await renew(a.rt);
const again = await renew(a.rt);
ok(lost.status === 200 && again.status === 200, 'recarregar no meio da renovação mantém a sessão', [lost.status, again.status]);
ok(again.body.refreshToken !== a.rt && (await renew(again.body.refreshToken)).status === 200, 'a sessão continua com o token novo');

// ---- duas abas ao mesmo tempo
const b = await account('b');
const tabs = await Promise.all([1, 2, 3, 4].map(() => renew(b.rt)));
ok(tabs.every((t) => t.status === 200), 'quatro renovações ao mesmo tempo passam', tabs.map((t) => t.status));

// ---- sair derruba também o token antigo ainda na tolerância
const c = await account('c');
const c1 = (await renew(c.rt)).body.refreshToken;
const other = (await post(`${API}/auth/login`, { email: c.email, password })).body.refreshToken;
await post(`${API}/auth/logout`, { refreshToken: c1 });
ok((await renew(c1)).status === 401 && (await renew(c.rt)).status === 401, 'depois de Sair, nem o token atual nem o anterior renovam');
ok((await renew(other)).status === 200, 'sair num aparelho não derruba o outro');

// ---- trocar a senha derruba tudo, inclusive o token na tolerância
const d = await account('d');
const d1 = (await renew(d.rt)).body;
const ch = await post(`${API}/auth/change-password`, { currentPassword: password, newPassword: 'trem5678' }, { authorization: `Bearer ${d1.accessToken}` });
ok(ch.status === 200 && (await renew(d.rt)).status === 401 && (await renew(d1.refreshToken)).status === 401, 'trocar a senha encerra também o token na tolerância');

// ---- sair com a renovação em andamento: o token usado para sair morre, e a renovação que terminar depois é recusada
const alive = [];
for (let i = 0; i < 5; i++) {
  const login = (await post(`${API}/auth/login`, { email: b.email, password })).body.refreshToken;
  if (!login) { await wait(6000); continue; } // limite de logins por minuto
  const going = renew(login);
  await wait(i * 4);
  await post(`${API}/auth/logout`, { refreshToken: login });
  await going;
  alive.push((await renew(login)).status);
}
ok(alive.length > 0 && alive.every((s) => s === 401), 'o token usado para Sair não renova mais, mesmo com renovação em andamento', alive);

// ---- pela web: o cookie antigo ainda renova e não é apagado
if (!process.env.SEM_WEB) {
  const e = await account('e');
  const cookie = `folks_rt=${e.rt}`;
  const w1 = await post(`${WEB}/api/sessao`, {}, { cookie });
  const w2 = await post(`${WEB}/api/sessao`, {}, { cookie });
  ok(w1.status === 200 && w2.status === 200 && /folks_rt=[^;]{20,}/.test(w2.setCookie), 'web: recarregar com o cookie antigo recebe um cookie novo', [w1.status, w2.status]);
}

// ---- a tolerância acaba, e reusar não estica o prazo
await wait(Math.max(0, 45_000 - (Date.now() - started)));
ok((await renew(a.rt)).status === 200, 'aos 45 s o token antigo ainda renova');
await wait(Math.max(0, 63_000 - (Date.now() - started)));
ok((await renew(a.rt)).status === 401, 'depois de 60 s o token antigo é recusado, mesmo tendo sido reusado');

console.log(`\n${total - fails}/${total} ok`);
process.exit(fails ? 1 : 0);
