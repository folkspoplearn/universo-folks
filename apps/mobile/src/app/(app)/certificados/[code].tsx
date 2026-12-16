import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { CERTIFICATE_SIZE, certificatePath, errorMessage, fitCertificate } from '@folks/shared';
import { SITE_URL } from '@/lib/env';
import { saveCertificatePdf } from '@/lib/certificate-pdf';
import { useSession } from '@/lib/session';
import { BackLink } from '@/components/back-link';
import { HtmlFrame } from '@/components/html-frame';
import { Button, ErrorBox, Loading, Screen, Text } from '@/components/ui';

/** O certificado (modelo do MASTER), com PDF e link público de validação. */
export default function CertificadoTela() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { api } = useSession();
  const q = useQuery({ queryKey: ['certificate-html', code], queryFn: () => api.certificates.html(code) });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const url = `${SITE_URL.replace(/\/$/, '')}${certificatePath(code)}`;

  async function pdf() {
    setBusy(true);
    setMsg(null);
    try { await saveCertificatePdf(q.data!); } catch (e) { setMsg(errorMessage(e)); }
    setBusy(false);
  }
  async function share() {
    setMsg(null);
    try {
      if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(url); setMsg('Link de validação copiado.'); return; }
      await Share.share({ message: `Meu certificado do Universo Folks: ${url}` });
    } catch { /* a pessoa fechou o menu de compartilhar */ }
  }
  return (
    <Screen refresh={false}>
      <BackLink label="Meus certificados" fallback="/certificados" />
      <Text weight="black" size={24} style={{ marginTop: 8 }}>Certificado</Text>
      <Text tone="dim" size={13} style={{ marginBottom: 14 }}>Código {code}</Text>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : (
        <View style={{ gap: 12 }}>
          <View style={{ aspectRatio: CERTIFICATE_SIZE.width / CERTIFICATE_SIZE.height, borderRadius: 14, overflow: 'hidden' }}><HtmlFrame html={fitCertificate(q.data!)} /></View>
          <Button title="Baixar PDF" onPress={pdf} loading={busy} />
          <Button title="Compartilhar" variant="ghost" onPress={share} />
          {msg && <Text weight="bold" tone="muted" accessibilityRole="alert">{msg}</Text>}
          <Text tone="dim" size={13}>O link compartilhado mostra a qualquer pessoa que o certificado é verdadeiro.</Text>
        </View>
      )}
    </Screen>
  );
}
