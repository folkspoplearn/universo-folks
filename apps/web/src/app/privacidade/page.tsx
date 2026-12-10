import type { Metadata } from 'next';
import { privacyPolicy } from '@folks/shared';
import { LegalDoc } from '@/components/legal/legal-doc';

export const metadata: Metadata = { title: 'Política de Privacidade', description: 'Como o Universo Folks trata os seus dados pessoais (LGPD).' };

export default function PrivacidadePage() {
  return <LegalDoc doc={privacyPolicy()} />;
}
