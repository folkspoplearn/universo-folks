import Link from 'next/link';
import type { Metadata } from 'next';
import { LEGAL_INFO, LEGAL_PATHS } from '@folks/shared';
import { LegalFooter } from '@/components/legal/legal-doc';

export const metadata: Metadata = { title: 'Suporte', description: 'Ajuda e contato do Universo Folks.' };

/** Página de suporte (URL pedida pela App Store e pelo Google Play). */
export default function SuportePage() {
  const faq: Array<[string, React.ReactNode]> = [
    ['Esqueci a senha', 'Na tela de entrar, toque em "Esqueci minha senha" e siga o link enviado por e-mail.'],
    ['Como cancelo o Premium?', 'Assinou pelo site: na tela Premium, toque em Cancelar; vale até o fim do período pago. Assinou pela App Store ou pelo Google Play: cancele na sua conta da loja.'],
    ['Minha empresa ou escola me deu acesso', 'Entre com o e-mail que a organização cadastrou. Se não recebeu o acesso, fale com o administrador da sua empresa ou escola.'],
    ['Como excluo minha conta?', <>No app, em Ajustes → Excluir minha conta, ou pelo site em <Link className="font-bold text-amber" href={LEGAL_PATHS.deleteAccount}>Excluir minha conta</Link>.</>],
  ];
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 md:py-14">
      <Link href="/" className="text-sm font-bold text-amber">← {LEGAL_INFO.product}</Link>
      <h1 className="mt-4 text-3xl font-extrabold">Suporte</h1>
      <p className="mt-4 leading-relaxed text-muted">Precisa de ajuda? Escreva para <b className="text-ink">{LEGAL_INFO.supportEmail}</b>. Respondemos em dias úteis.</p>
      {faq.map(([q, a]) => (
        <section key={q} className="mt-6">
          <h2 className="font-extrabold">{q}</h2>
          <p className="mt-1 leading-relaxed text-muted">{a}</p>
        </section>
      ))}
      <LegalFooter />
    </main>
  );
}
