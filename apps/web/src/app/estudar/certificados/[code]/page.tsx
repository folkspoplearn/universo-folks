'use client';

import { useParams } from 'next/navigation';
import { CertificateView } from '@/components/certificate';
import { Back } from '@/components/proto/ui';

export default function CertificadoAlunoPage() {
  const code = decodeURIComponent(useParams<{ code: string }>().code);
  return (
    <div className="wrap">
      <Back href="/estudar/certificados">Meus certificados</Back>
      <div><h1 style={{ fontSize: 28 }}>Certificado</h1><p className="sub" style={{ marginTop: 4 }}>Código {code}</p></div>
      <CertificateView code={code} />
    </div>
  );
}
