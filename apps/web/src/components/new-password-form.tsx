'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { LEGAL_PATHS, PASSWORD_HINT, errorMessage, newPasswordProblem } from '@folks/shared';
import { useSession } from '@/lib/session';
import { AuthCard, FormError } from './auth-card';
import { FormInput, PasswordInput } from './password-input';
import { Button } from './ui';

/** Tela dos links enviados por e-mail: /nova-senha (esqueci a senha) e /convite (a empresa convidou). */
export function NewPasswordForm({ invite }: { invite?: boolean }) {
  const { resetPassword } = useSession();
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = newPasswordProblem(password, again);
    if (p) return setError(p);
    setBusy(true);
    setError(null);
    try {
      await resetPassword({ token, password, ...(name.trim() ? { displayName: name.trim() } : {}) });
      router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const expired = invite
    ? <>O link do convite está incompleto ou já foi usado. Se você já criou a senha, <Link href="/entrar" className="font-bold text-amber">entre na sua conta</Link>. Se não, peça um novo convite ao administrador da sua empresa.</>
    : <>O link está incompleto ou já foi usado. <Link href="/esqueci-senha" className="font-bold text-amber">Peça um link novo</Link>.</>;
  return (
    <AuthCard title={invite ? 'Você foi convidado!' : 'Criar nova senha'} subtitle={invite ? 'Crie a sua senha para entrar na sua empresa.' : 'Ao salvar, você já entra na sua conta.'}
      footer={<Link href="/entrar" className="font-extrabold text-amber">Ir para entrar</Link>}>
      {token.length < 10 ? <p className="text-muted">{expired}</p> : (
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {invite && <FormInput label="Como quer ser chamado? (opcional)" autoComplete="nickname" maxLength={20} value={name} onChange={setName} />}
          <PasswordInput label="Senha nova" autoComplete="new-password" autoFocus={!invite} value={password} onChange={setPassword} hint={PASSWORD_HINT} />
          <PasswordInput label="Repita a senha nova" autoComplete="new-password" value={again} onChange={setAgain} />
          {error && <FormError>{error}{/link/i.test(error) && !invite && <> <Link href="/esqueci-senha" className="underline">Pedir link novo</Link></>}</FormError>}
          <Button type="submit" full loading={busy} disabled={!password || !again}>{invite ? 'Criar senha e entrar' : 'Salvar e entrar'}</Button>
          {invite && <p className="text-center text-xs text-dim">Conheça os <Link href={LEGAL_PATHS.terms} className="underline">Termos de Uso</Link> e a <Link href={LEGAL_PATHS.privacy} className="underline">Política de Privacidade</Link>.</p>}
        </form>
      )}
    </AuthCard>
  );
}
