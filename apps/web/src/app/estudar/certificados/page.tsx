'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { certificateTitle, fmt } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Card, ErrorBox, Loading, PageTitle } from '@/components/ui';

export default function CertificadosPage() {
  const { api } = useSession();
  const q = useQuery({ queryKey: ['certificates'], queryFn: () => api.certificates.mine() });
  return (
    <>
      <PageTitle title="Meus certificados" subtitle="Tudo o que você já conquistou." />
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data!.length ? (
        <Card className="p-8 text-center"><div className="text-5xl" aria-hidden>🏆</div><p className="mt-3 font-bold">Você ainda não tem certificados.</p><p className="mt-1 text-muted">Conclua um curso com certificado e passe na prova para ganhar o primeiro.</p><Link href="/estudar/planetas" className="mt-4 inline-block font-extrabold text-amber">Ver cursos</Link></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {q.data!.map((c) => (
            <Link key={c.id} href={`/estudar/certificados/${encodeURIComponent(c.code)}`}>
              <Card className="flex items-center gap-4 transition hover:border-amber/60">
                <span className="text-4xl" aria-hidden>{c.type === 'PLANET' ? '🪐' : '🏆'}</span>
                <span className="min-w-0"><span className="block font-extrabold">{certificateTitle(c)}</span><span className="block text-sm text-muted">{fmt.date(c.issuedAt)}{c.scorePct != null ? ` · nota ${c.scorePct}%` : ''}</span></span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
