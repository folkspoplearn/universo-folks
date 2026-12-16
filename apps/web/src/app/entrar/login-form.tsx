'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { errorMessage } from '@folks/shared';
import { AREA_HOME, useSession } from '@/lib/session';
import { AuthCard, FormError } from '@/components/auth-card';
import { FormInput, PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui';

export function LoginForm() {
  const { login, status, area, api } = useSession();
  const router = useRouter();
  const volta = useSearchParams().get('volta');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === 'auth' && area && !busy) router.replace(AREA_HOME[area]);
  }, [status, area, busy, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const s = await login(email, password);
      // mais de um perfil (ex.: Master + Individual, ou empresa + Individual)? deixa escolher
      const contexts = await api.auth.contexts().catch(() => []);
      const target = volta && volta.startsWith('/') && !volta.startsWith('//') ? volta : null;
      if (target) router.replace(target);
      else if (contexts.length > 2 || (contexts.length === 2 && s.context.mode === 'PLATFORM')) router.replace('/contexto');
      else router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthCard subtitle="Aprender um pouco todo dia."
      footer={<>Ainda não tem conta? <Link href="/cadastro" className="font-extrabold text-amber">Criar conta grátis</Link></>}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <FormInput label="E-mail" type="email" autoComplete="email" required value={email} onChange={setEmail} />
        <PasswordInput label="Senha" required value={password} onChange={setPassword} />
        <Link href="/esqueci-senha" className="-mt-1 self-end text-sm font-bold text-amber">Esqueci minha senha</Link>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={busy} full disabled={!email || !password}>Entrar</Button>
        <p className="text-center text-xs text-dim">Master, administradores de empresa, colaboradores e alunos entram por aqui.</p>
      </form>
    </AuthCard>
  );
}
