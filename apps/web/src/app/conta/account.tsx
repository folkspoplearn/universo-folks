'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LEGAL_PATHS, PASSWORD_HINT, errorMessage, newPasswordProblem } from '@folks/shared';
import { AREA_HOME, useSession } from '@/lib/session';
import { FormError } from '@/components/auth-card';
import { Offline } from '@/components/guard';
import { LegalFooter } from '@/components/legal/legal-doc';
import { FormInput, PasswordInput } from '@/components/password-input';
import { Button, Card, ErrorBox, Loading } from '@/components/ui';

/** Minha conta, para todos os perfis: nome, senha, código da empresa, sair e excluir. */
export function Account() {
  const { status, area, context, user, api, logout, retry } = useSession();
  const router = useRouter();
  useEffect(() => { if (status === 'anon') router.replace('/entrar?volta=/conta'); }, [status, router]);
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.me.get(), enabled: status === 'auth' });
  if (status === 'offline') return <Offline onRetry={retry} />;
  if (status !== 'auth' || !area || !user) return <Loading label="Abrindo…" />;
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-10">
      <Link href={AREA_HOME[area]} className="text-sm font-bold text-amber">← Voltar</Link>
      <h1 className="text-3xl font-extrabold">Minha conta</h1>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-extrabold">Perfil</h2>
        {me.error ? <ErrorBox error={me.error} onRetry={() => me.refetch()} /> : !me.data ? <Loading /> : <ProfileForm key={me.data.id} initial={me.data.displayName || me.data.name} email={me.data.email} />}
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-extrabold">Trocar senha</h2>
        <PasswordForm />
      </Card>
      {context?.mode === 'B2C' && (
        <Card className="p-6">
          <h2 className="text-lg font-extrabold">Entrar na minha empresa</h2>
          <p className="mb-4 mt-1 text-sm text-muted">Use o código que a sua empresa passou.</p>
          <JoinForm />
        </Card>
      )}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-6">
        <Button variant="ghost" onClick={async () => { await logout(); router.replace('/entrar'); }}>Sair da conta</Button>
        <Link href={LEGAL_PATHS.deleteAccount} className="text-sm font-bold text-red">Excluir minha conta</Link>
      </Card>
      <LegalFooter />
    </main>
  );
}

const Saved = ({ children }: { children: React.ReactNode }) => <p role="status" className="text-sm font-bold text-green">{children}</p>;

function ProfileForm({ initial, email }: { initial: string; email: string }) {
  const { api } = useSession();
  const qc = useQueryClient();
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.me.update({ displayName: name.trim() });
      setSaved(name.trim());
      setMsg({ ok: true, text: 'Perfil salvo.' });
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (err) { setMsg({ ok: false, text: errorMessage(err) }); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormInput label="Como quer ser chamado?" autoComplete="nickname" maxLength={20} value={name} onChange={(v) => { setName(v); setMsg(null); }} />
      <FormInput label="E-mail da conta" value={email} disabled onChange={() => undefined} />
      {msg && (msg.ok ? <Saved>{msg.text}</Saved> : <FormError>{msg.text}</FormError>)}
      <Button type="submit" className="self-start" loading={busy} disabled={!name.trim() || name.trim() === saved}>Salvar perfil</Button>
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useSession();
  const [f, setF] = useState({ cur: '', next: '', again: '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = newPasswordProblem(f.next, f.again);
    if (p) return setMsg({ ok: false, text: p });
    setBusy(true);
    setMsg(null);
    try {
      await changePassword(f.cur, f.next);
      setF({ cur: '', next: '', again: '' });
      setMsg({ ok: true, text: 'Senha alterada. Os outros aparelhos foram desconectados.' });
    } catch (err) { setMsg({ ok: false, text: errorMessage(err) }); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <PasswordInput label="Senha atual" value={f.cur} onChange={(cur) => setF({ ...f, cur })} />
      <PasswordInput label="Senha nova" autoComplete="new-password" value={f.next} onChange={(next) => setF({ ...f, next })} hint={PASSWORD_HINT} />
      <PasswordInput label="Repita a senha nova" autoComplete="new-password" value={f.again} onChange={(again) => setF({ ...f, again })} />
      {msg && (msg.ok ? <Saved>{msg.text}</Saved> : <FormError>{msg.text}</FormError>)}
      <Button type="submit" className="self-start" loading={busy} disabled={!f.cur || !f.next || !f.again}>Salvar nova senha</Button>
    </form>
  );
}

function JoinForm() {
  const { joinCompany } = useSession();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try { await joinCompany(code); router.replace('/'); }
    catch (err) { setError(errorMessage(err)); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormInput label="Código da empresa" autoCapitalize="characters" placeholder="Ex.: ORBITA-2026" value={code} onChange={(v) => setCode(v.toUpperCase())} />
      {error && <FormError>{error}</FormError>}
      <Button type="submit" className="self-start" loading={busy} disabled={code.trim().length < 4}>Entrar na empresa</Button>
    </form>
  );
}
