'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { certificateTitle, fmt } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Back, Icon } from '@/components/proto/ui';

export default function CertificadosPage() {
  const { api } = useSession();
  const q = useQuery({ queryKey: ['certificates'], queryFn: () => api.certificates.mine() });
  return (
    <div className="wrap">
      <Back href="/estudar/ajustes">Ajustes</Back>
      <div><h1 style={{ fontSize: 28 }}>Meus certificados</h1><p className="sub" style={{ marginTop: 4 }}>Tudo o que você já conquistou.</p></div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data!.length ? (
        <div className="card notice" style={{ textAlign: 'center', alignItems: 'center' }}>
          <div style={{ fontSize: 44 }} aria-hidden>🏆</div>
          <b>Você ainda não tem certificados.</b>
          <p>Conclua um curso com certificado e passe na prova para ganhar o primeiro.</p>
          <Link href="/estudar/planetas" className="btn sm">Ver cursos</Link>
        </div>
      ) : (
        <div className="list">
          {q.data!.map((c) => (
            <Link key={c.id} className="card track-c" href={`/estudar/certificados/${encodeURIComponent(c.code)}`} style={{ gridTemplateColumns: '48px 1fr auto' }}>
              <span style={{ fontSize: 34, textAlign: 'center' }} aria-hidden>{c.type === 'PLANET' ? '🪐' : '🏆'}</span>
              <span className="tx"><b>{certificateTitle(c)}</b><small style={{ color: 'var(--muted)', fontWeight: 600 }}>{fmt.date(c.issuedAt)}{c.scorePct != null ? ` · nota ${c.scorePct}%` : ''}</small></span>
              <Icon name="r" size={18} style={{ color: 'var(--dim)' }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
