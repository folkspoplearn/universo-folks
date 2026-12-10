import type { Metadata } from 'next';
import { termsOfUse } from '@folks/shared';
import { LegalDoc } from '@/components/legal/legal-doc';

export const metadata: Metadata = { title: 'Termos de Uso', description: 'Termos de Uso do Universo Folks.' };

export default function TermosPage() {
  return <LegalDoc doc={termsOfUse()} />;
}
