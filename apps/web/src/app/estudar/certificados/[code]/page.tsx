'use client';

import { useParams } from 'next/navigation';
import { CertificateView } from '@/components/certificate';
import { PageTitle } from '@/components/ui';

export default function CertificadoAlunoPage() {
  const code = decodeURIComponent(useParams<{ code: string }>().code);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle back={{ href: '/estudar/certificados', label: 'Meus certificados' }} title="Certificado" subtitle={`Código ${code}`} />
      <CertificateView code={code} />
    </div>
  );
}
