'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LEGAL_INFO, authApi, errorMessage, isEmailOk } from '@folks/shared';
import { PUBLIC_API_URL } from '@/lib/env';
import { AuthCard, FormError } from '@/components/auth-card';
import { FormInput } from '@/components/password-input';
import { Button } from '@/components/ui';

/** Pede o link de nova senha. A resposta é a mesma com ou sem conta (não revela quem está cadastrado). */
export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isEmailOk(email)) return setError('Confira o e-mail.');
    setBusy(true);
    setError(null);
    try { await authApi(PUBLIC_API_URL).forgotPassword(email.trim()); setSentTo(email.trim()); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <AuthCard title="Esqueci minha senha" subtitle={sentTo ? undefined : 'Enviamos um link para você criar uma senha nova.'}
      footer={<Link href="/entrar" className="font-extrabold text-amber">← Voltar para entrar</Link>}>
      {sentTo ? (
        <div className="flex flex-col gap-3" role="status">
          <h2 className="text-lg font-extrabold">Confira o seu e-mail</h2>
          <p className="text-muted">Se <b className="text-ink">{sentTo}</b> tiver uma conta, o link chega em alguns minutos. Ele vale por 1 hora.</p>
          <p className="text-sm text-dim">Não chegou? Veja a caixa de spam ou escreva para {LEGAL_INFO.supportEmail}.</p>
          <Button variant="ghost" onClick={() => setSentTo(null)}>Usar outro e-mail ou enviar de novo</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <FormInput label="E-mail da conta" type="email" autoComplete="email" autoFocus value={email} onChange={setEmail} />
          {error && <FormError>{error}</FormError>}
          <Button type="submit" full loading={busy} disabled={!email}>Enviar link</Button>
        </form>
      )}
    </AuthCard>
  );
}
