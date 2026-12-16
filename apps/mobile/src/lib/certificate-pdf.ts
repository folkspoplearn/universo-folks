import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { CERTIFICATE_SIZE } from '@folks/shared';

/** Gera o PDF no aparelho e abre o menu de salvar/compartilhar. */
export async function saveCertificatePdf(html: string) {
  const { uri } = await Print.printToFileAsync({ html, width: Math.round((CERTIFICATE_SIZE.width * 72) / 96), height: Math.round((CERTIFICATE_SIZE.height * 72) / 96) });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Salvar certificado' });
}
