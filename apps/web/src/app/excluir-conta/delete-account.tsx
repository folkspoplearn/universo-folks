'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LEGAL_INFO, LEGAL_PATHS, errorMessage } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Button, Card } from '@/components/ui';
import { LegalFooter } from '@/components/legal/legal-doc';

/**
 * Exclusão de conta pela web (exigida pelo Google Play: URL fora do app) e explicação do que acontece.
 * Logado: confirma com a senha e exclui. Sem login: entra e volta para cá.
 */
export function DeleteAccount() {
  const { status, user, api, logout } = useSession();
  const [password, setPassword] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.http.post('/me/delete-account', { password });
      setDone(true);
      await logout().catch(() => undefined);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 md:py-14">
      <Link href="/" className="text-sm font-bold text-amber">← {LEGAL_INFO.product}</Link>
      <h1 className="mt-4 text-3xl font-extrabold">Excluir minha conta</h1>
      <div className="mt-6 space-y-3 leading-relaxed text-muted">
        <p>A exclusão é definitiva. Ao excluir a conta:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>seus dados pessoais (nome, e-mail, data de nascimento, foto) são apagados ou anonimizados;</li>
          <li>o progresso, o XP e as preferências deixam de estar ligados a você;</li>
          <li>você sai da empresa, escola ou secretaria a que estiver vinculado;</li>
          <li>todas as sessões são encerradas, em todos os aparelhos.</li>
        </ul>
        <p>Guardamos só o que a lei obriga, como dados fiscais de pagamentos, pelo prazo legal. Os certificados já emitidos continuam verificáveis pelo código.</p>
        <p><b className="text-ink">Assinatura pela App Store ou Google Play:</b> excluir a conta não cancela a cobrança da loja. Cancele também na sua conta Apple ou Google.</p>
        <p>Também dá para excluir pelo aplicativo: Ajustes → Excluir minha conta. Dúvidas: {LEGAL_INFO.privacyEmail}. Veja a <Link href={LEGAL_PATHS.privacy} className="font-bold text-amber">Política de Privacidade</Link>.</p>
      </div>

      <Card className="mt-8 p-6">
        {done ? (
          <p className="font-bold text-green">Sua conta foi excluída. Sentiremos sua falta!</p>
        ) : status === 'auth' ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">Conectado como <b>{user?.email}</b>.</p>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold text-muted">Confirme com a sua senha</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                className="rounded-xl border border-line bg-bg-2 px-4 py-3 text-ink outline-none focus:border-amber" />
            </label>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-1" />
              <span>Entendi que a exclusão é definitiva e não pode ser desfeita.</span>
            </label>
            {error && <p role="alert" className="rounded-xl bg-red/10 px-3 py-2 text-sm font-bold text-red">{error}</p>}
            <Button variant="danger" loading={busy} disabled={!password || !sure} onClick={submit}>Excluir minha conta</Button>
          </div>
        ) : status === 'anon' ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">Entre na sua conta para confirmar a exclusão.</p>
            <Link href={`/entrar?volta=${encodeURIComponent(LEGAL_PATHS.deleteAccount)}`}><Button full>Entrar para excluir</Button></Link>
          </div>
        ) : (
          <p className="text-sm text-dim">Carregando…</p>
        )}
      </Card>
      <LegalFooter />
    </main>
  );
}
