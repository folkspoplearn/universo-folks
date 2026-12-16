'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { CERTIFICATE_SIZE, certificatePath } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Button, Card, ErrorBox, Loading } from './ui';

/** Atalho para abrir um certificado emitido. */
export function CertificateActions({ code, title }: { code: string; title: string }) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 border-amber/50">
      <div><p className="font-extrabold">🏆 {title}</p><p className="text-sm text-dim">Código {code}</p></div>
      <Link href={`/estudar/certificados/${encodeURIComponent(code)}`} className="rounded-2xl bg-amber px-5 py-3 text-sm font-extrabold text-on-amber">Ver e baixar</Link>
    </Card>
  );
}

/**
 * O certificado (HTML do modelo do MASTER) num iframe sem scripts, reduzido para caber na tela.
 * "Baixar PDF" usa a impressão do navegador: o arquivo sai em A4 paisagem, com o texto selecionável.
 */
export function CertificateView({ code }: { code: string }) {
  const { api } = useSession();
  const q = useQuery({ queryKey: ['certificate-html', code], queryFn: () => api.certificates.html(code) });
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / CERTIFICATE_SIZE.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [q.data]);
  if (q.isLoading) return <Loading label="Abrindo o certificado…" />;
  if (q.error) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  return (
    <div className="flex flex-col gap-4">
      <div ref={box} className="overflow-hidden rounded-2xl border border-line" style={{ aspectRatio: `${CERTIFICATE_SIZE.width} / ${CERTIFICATE_SIZE.height}` }}>
        <iframe ref={frame} title="Certificado" srcDoc={q.data} sandbox="allow-same-origin allow-modals" scrolling="no"
          style={{ ...CERTIFICATE_SIZE, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => { frame.current?.contentWindow?.focus(); frame.current?.contentWindow?.print(); }}>Baixar PDF</Button>
        <Button variant="ghost" onClick={async () => { await navigator.clipboard.writeText(`${location.origin}${certificatePath(code)}`); setCopied(true); }}>{copied ? 'Link copiado ✓' : 'Copiar link de validação'}</Button>
      </div>
      <p className="text-sm text-dim">Na janela que abrir, escolha “Salvar como PDF”. O link de validação mostra a qualquer pessoa que o certificado é verdadeiro.</p>
    </div>
  );
}
