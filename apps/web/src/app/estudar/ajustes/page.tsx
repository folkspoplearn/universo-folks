'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DAILY_GOALS, PROFILE_LABEL, contextTitle, errorMessage, isStudyContext, newPasswordProblem, profileOf, sameContext, type Preferences } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Astro, Chip, Hud, Icon, cx } from '@/components/proto/ui';

/** Ajustes (config() do protótipo): perfil, experiência, empresa, trocar perfil e conta. */
export default function AjustesPage() {
  const { api, user, context, switchContext, joinCompany, logout } = useSession();
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.me.get() });
  const progress = useQuery({ queryKey: ['me', 'progress'], queryFn: () => api.me.progress() });
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences() });
  const contexts = useQuery({ queryKey: ['contexts'], queryFn: () => api.auth.contexts() });
  const [err, setErr] = useState<string | null>(null);

  const inCompany = context?.mode === 'TENANT';
  const others = (contexts.data ?? []).filter((c) => isStudyContext({ mode: c.mode, role: c.role }) && !(context && sameContext(context, c)));
  const hasCompany = (contexts.data ?? []).some((c) => c.mode === 'TENANT');
  const companyName = inCompany ? contexts.data?.find((c) => c.mode === 'TENANT' && c.tenantId === context?.tenantId)?.label : undefined;

  const savePrefs = useMutation({
    mutationFn: (b: Partial<Preferences>) => api.me.updatePreferences(b),
    onMutate: (b) => { qc.setQueryData<Preferences>(['me', 'preferences'], (old) => (old ? { ...old, ...b } : old)); },
    onSuccess: (p) => { qc.setQueryData(['me', 'preferences'], p); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); },
    onError: (e) => { setErr(errorMessage(e)); void prefs.refetch(); },
  });
  const p = prefs.data;
  const lv = progress.data;

  return (
    <div className="wrap">
      <Hud streak={lv?.streakDays ?? 0} xp={lv?.totalXp ?? 0} premium={me.data?.premium} />
      <h1 style={{ fontSize: 28 }}>Ajustes</h1>

      <section className="card setcard">
        <div className="prof">
          <Astro />
          <div>
            <span className="eyebrow">{context ? PROFILE_LABEL[profileOf(context)] : 'Perfil'}</span>
            <b className="pname">{me.data?.displayName || user?.name}</b>
            <small>{lv ? `Nível ${lv.level} · Jornada de ${lv.streakDays} ${lv.streakDays === 1 ? 'dia' : 'dias'}` : user?.email}</small>
          </div>
        </div>
        {me.data && <ProfileForm key={me.data.displayName || me.data.name} initial={me.data.displayName || me.data.name} email={me.data.email} />}
      </section>

      <h2 className="setsec">Experiência</h2>
      <section className="card setcard flush">
        {p ? (
          <>
            <Switch label="Efeitos sonoros" sub="Sons de acerto e erro. O áudio das aulas continua tocando." on={p.soundEffects} onChange={(v) => savePrefs.mutate({ soundEffects: v })} />
            <Switch label="Cronômetro nas perguntas" sub="Responder rápido vale mais XP. Desligado, todo acerto vale 10 XP." on={p.questionTimer} onChange={(v) => savePrefs.mutate({ questionTimer: v })} />
            <Switch label="Narração em voz alta" sub="Nos cursos da Escola, a voz do aparelho lê as telas e as perguntas. No 1º ano lê sozinha; nos outros, pelo botão 🔊." on={p.narration ?? true} onChange={(v) => savePrefs.mutate({ narration: v })} />
            <Switch label="Reduzir animações" sub="Deixa o astronauta e a tela mais quietos." on={p.reduceAnimations} onChange={(v) => savePrefs.mutate({ reduceAnimations: v })} />
            <div className="setrow static"><span><b>Meta diária</b><small>Quanto XP você quer fazer por dia.</small></span></div>
            <div className="chips goalchips">{DAILY_GOALS.map((g) => <Chip key={g} label={`${g} XP`} on={p.dailyGoalXp === g} onClick={() => savePrefs.mutate({ dailyGoalXp: g })} />)}</div>
            <Switch label="Lembrete diário" sub="Chega como notificação no app do celular." on={p.dailyReminder} onChange={(v) => savePrefs.mutate({ dailyReminder: v })} />
            {p.dailyReminder && <ReminderTime key={p.reminderTime} value={p.reminderTime} onSave={(t) => savePrefs.mutate({ reminderTime: t })} />}
          </>
        ) : <p className="sub" style={{ padding: 16 }}>Carregando…</p>}
      </section>

      {(inCompany || !hasCompany) && (
        <>
          <h2 className="setsec">Empresa</h2>
          <section className="card setcard">
            {inCompany ? (
              <div className="prof">
                <span className="omark" style={{ width: 48, height: 48, fontSize: 17 }}>{(companyName ?? '··').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
                <div><b className="pname">{companyName ?? 'Sua empresa'}</b><small>Biblioteca liberada pela empresa · com certificado</small></div>
              </div>
            ) : (
              <>
                <p className="sub" style={{ margin: 0 }}>Sua empresa usa a Folks? Digite o código que ela enviou pra liberar a biblioteca e as trilhas da empresa.</p>
                <JoinCompany onJoin={joinCompany} />
              </>
            )}
          </section>
        </>
      )}

      {others.length > 0 && (
        <>
          <h2 className="setsec">Trocar perfil</h2>
          <section className="card setcard flush">
            {others.map((c) => {
              const t = contextTitle(c);
              return (
                <button key={`${c.mode}:${c.tenantId ?? ''}`} className="setrow" onClick={async () => { setErr(null); try { await switchContext(c.mode, c.tenantId); } catch (e) { setErr(errorMessage(e)); } }}>
                  <span><b>{t.title}</b><small>{t.subtitle}</small></span><Chev />
                </button>
              );
            })}
          </section>
        </>
      )}

      <h2 className="setsec">Conta</h2>
      <section className="card setcard flush">
        <ChangePassword />
        <Link className="setrow" href="/conta"><span><b>Minha conta</b><small>E-mail, senha e sessões.</small></span><Chev /></Link>
        {!inCompany && <Link className="setrow" href="/estudar/premium"><span><b>Assinatura</b><small>{me.data?.entitlements?.plan?.name ?? (me.data?.premium ? 'Folks Premium ativo' : 'Plano grátis')}</small></span><Chev /></Link>}
        <button className="setrow" onClick={() => void logout()}><span><b>Sair da conta</b></span><Chev /></button>
      </section>

      <h2 className="setsec">Conquistas</h2>
      <section className="card setcard flush">
        <Link className="setrow" href="/estudar/certificados"><span><b>Meus certificados</b><small>Ver, baixar em PDF e compartilhar.</small></span><Chev /></Link>
      </section>

      <h2 className="setsec">Privacidade e termos</h2>
      <section className="card setcard flush">
        <Link className="setrow" href="/suporte"><span><b>Ajuda e suporte</b></span><Chev /></Link>
        <Link className="setrow" href="/termos"><span><b>Termos de Uso</b></span><Chev /></Link>
        <Link className="setrow" href="/privacidade"><span><b>Política de Privacidade</b><small>Quais dados usamos e os seus direitos (LGPD).</small></span><Chev /></Link>
        <Link className="setrow danger" href="/excluir-conta"><span><b>Excluir minha conta</b><small>Apaga seus dados pessoais. Não dá para desfazer.</small></span><Chev /></Link>
      </section>

      {err && <p role="alert" style={{ color: '#ff8a96', fontWeight: 800 }}>{err}</p>}
    </div>
  );
}

/** sw(): linha com interruptor. */
function Switch({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="setrow" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span><b>{label}</b>{sub && <small>{sub}</small>}</span>
      <span className={cx('switch', on && 'on')}><i /></span>
    </button>
  );
}

function ProfileForm({ initial, email }: { initial: string; email: string }) {
  const { api } = useSession();
  const qc = useQueryClient();
  const [name, setName] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = useMutation({
    mutationFn: () => api.me.update({ displayName: name.trim() }),
    onSuccess: () => { setMsg({ ok: true, text: 'Perfil salvo.' }); void qc.invalidateQueries({ queryKey: ['me'] }); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); },
    onError: (e) => setMsg({ ok: false, text: errorMessage(e) }),
  });
  return (
    <>
      <label className="fld"><span>Como quer ser chamado?</span><input className="inp" maxLength={20} placeholder="Seu nome ou apelido" autoComplete="nickname" value={name} onChange={(e) => { setName(e.target.value); setMsg(null); }} /></label>
      <label className="fld"><span>E-mail da conta</span><input className="inp" type="email" value={email} readOnly style={{ opacity: 0.6 }} /></label>
      {msg && <p className="pwmsg" role="status" style={{ color: msg.ok ? 'var(--green)' : '#ff8a96' }}>{msg.text}</p>}
      <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => save.mutate()} disabled={!name.trim() || name.trim() === initial || save.isPending}>Salvar perfil</button>
    </>
  );
}

function ReminderTime({ value, onSave }: { value: string; onSave: (t: string) => void }) {
  const [t, setT] = useState(value);
  const ok = /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  return (
    <label className="setrow static">
      <span><b>Horário do lembrete</b></span>
      <input className="inp time" type="time" value={t} onChange={(e) => setT(e.target.value)} onBlur={() => { if (ok && t !== value) onSave(t); }} />
    </label>
  );
}

function JoinCompany({ onJoin }: { onJoin: (code: string) => Promise<unknown> }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <label className="fld"><span>Código da empresa</span><input className="inp" placeholder="EX.: ORBITA-2026" autoComplete="off" style={{ textTransform: 'uppercase' }} value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(null); }} /></label>
      {err && <p className="pwmsg" role="alert" style={{ color: '#ff8a96' }}>{err}</p>}
      <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={code.trim().length < 4 || busy}
        onClick={async () => { setBusy(true); try { await onJoin(code); } catch (e) { setErr(errorMessage(e)); setBusy(false); } }}>Entrar</button>
    </>
  );
}

function ChangePassword() {
  const { changePassword } = useSession();
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = useMutation({
    mutationFn: () => changePassword(cur, next),
    onSuccess: () => { setMsg({ ok: true, text: 'Senha alterada. Os outros aparelhos foram desconectados.' }); setCur(''); setNext(''); setAgain(''); },
    onError: (e) => setMsg({ ok: false, text: errorMessage(e) }),
  });
  function submit() {
    const pr = newPasswordProblem(next, again);
    if (pr) return setMsg({ ok: false, text: pr });
    save.mutate();
  }
  return (
    <>
      <button className="setrow" aria-expanded={open} onClick={() => { setOpen((v) => !v); setMsg(null); }}><span><b>Trocar senha</b><small>Use pelo menos 8 caracteres, com letras e números.</small></span><Chev /></button>
      {open && (
        <div className="pwform">
          <label className="fld"><span>Senha atual</span><input className="inp" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></label>
          <label className="fld"><span>Nova senha</span><input className="inp" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></label>
          <label className="fld"><span>Repita a nova senha</span><input className="inp" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></label>
          {msg && <p className={cx('pwmsg', !msg.ok && 'err')} role="status" style={msg.ok ? { color: 'var(--green)' } : undefined}>{msg.text}</p>}
          <button className="btn green" onClick={submit} disabled={!cur || !next || !again || save.isPending}>Salvar nova senha</button>
        </div>
      )}
    </>
  );
}

/** `.setrow>svg` do protótipo: seta pequena e discreta à direita. */
function Chev() { return <Icon name="r" size={18} style={{ color: 'var(--dim)' }} />; }
