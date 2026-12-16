import type { Metadata } from 'next';
import Link from 'next/link';
import { ApiError, certificateTitle, createApiClient, fmt, type CertificateCheck } from '@folks/shared';
import { SERVER_API_URL } from '@/lib/env';
import { Card } from '@/components/ui';

// página pública com nome de pessoa: fora dos buscadores
export const metadata: Metadata = { title: 'Validar certificado', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Validação pública (link e código impressos no certificado). */
export default async function ValidarCertificadoPage({ params }: PageProps<'/certificado/[code]'>) {
  const code = decodeURIComponent((await params).code);
  const api = createApiClient({ baseUrl: SERVER_API_URL, getAccessToken: () => null, refresh: async () => null });
  let c: CertificateCheck | null = null;
  let offline = false;
  try { c = await api.certificates.verify(code); } catch (e) { offline = !(e instanceof ApiError && e.status === 404); }
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <p className="mb-5 text-center text-xl font-extrabold">Universo <span className="text-amber">Folks</span></p>
        <Card className={c?.valid ? 'border-green/50 p-7' : 'border-red/40 p-7'}>
          {offline ? <><h1 className="text-xl font-extrabold">Não foi possível conferir agora</h1><p className="mt-2 text-muted">Tente de novo em alguns instantes.</p></>
            : !c ? <><h1 className="text-xl font-extrabold text-red">Certificado não encontrado</h1><p className="mt-2 text-muted">Confira o código <b className="text-ink">{code}</b>.</p></>
              : (
                <>
                  <h1 className={`text-xl font-extrabold ${c.valid ? 'text-green' : 'text-red'}`}>{c.valid ? '✓ Certificado válido' : '✕ Certificado cancelado'}</h1>
                  <dl className="mt-5 flex flex-col gap-3 text-sm">
                    {([['Nome', c.data.studentName], [c.type === 'PLANET' ? 'Formação' : 'Curso', certificateTitle(c)], ['Empresa', c.data.tenantName], ['Emitido em', fmt.date(c.issuedAt)], ['Código', c.code]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-dim">{k}</dt><dd className="text-base font-bold">{v}</dd></div>)}
                  </dl>
                </>
              )}
        </Card>
        <p className="mt-5 text-center text-sm"><Link href="/" className="font-bold text-amber">Conhecer o Universo Folks</Link></p>
      </div>
    </main>
  );
}
