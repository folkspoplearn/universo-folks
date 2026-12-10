import Link from 'next/link';
import { LEGAL_INFO, LEGAL_PATHS, legalPending, type LegalDocument } from '@folks/shared';

/** Página pública de documento legal (Termos, Privacidade). Sem login: as lojas exigem a URL aberta. */
export function LegalDoc({ doc }: { doc: LegalDocument }) {
  const pending = legalPending();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <Link href="/" className="text-sm font-bold text-amber">← {LEGAL_INFO.product}</Link>
      <h1 className="mt-4 text-3xl font-extrabold">{doc.title}</h1>
      <p className="mt-1 text-sm text-dim">Versão de {doc.updatedAt}</p>
      {pending.length > 0 && (
        <p role="note" className="mt-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
          Rascunho em revisão: faltam os dados da empresa e a revisão jurídica antes da publicação.
        </p>
      )}
      <p className="mt-6 leading-relaxed text-muted">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-lg font-extrabold">{s.title}</h2>
          {s.blocks.map((b, i) =>
            'p' in b ? (
              <p key={i} className="mt-3 leading-relaxed text-muted">{b.p}</p>
            ) : (
              <ul key={i} className="mt-3 list-disc space-y-2 pl-6 leading-relaxed text-muted">
                {b.list.map((li) => <li key={li}>{li}</li>)}
              </ul>
            ),
          )}
        </section>
      ))}
      <LegalFooter />
    </main>
  );
}

export function LegalFooter() {
  return (
    <nav aria-label="Documentos" className="mt-12 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-line pt-6 text-xs text-dim">
      <Link href={LEGAL_PATHS.terms} className="hover:text-ink">Termos de Uso</Link>
      <Link href={LEGAL_PATHS.privacy} className="hover:text-ink">Política de Privacidade</Link>
      <Link href={LEGAL_PATHS.deleteAccount} className="hover:text-ink">Excluir minha conta</Link>
      <Link href={LEGAL_PATHS.support} className="hover:text-ink">Suporte</Link>
    </nav>
  );
}
