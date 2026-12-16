import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NewPasswordForm } from '@/components/new-password-form';

// o link carrega um código de uso único: fora dos buscadores e sem vazar no "referrer"
export const metadata: Metadata = { title: 'Criar nova senha', robots: { index: false }, referrer: 'no-referrer' };

export default function NovaSenhaPage() {
  return <Suspense><NewPasswordForm /></Suspense>;
}
