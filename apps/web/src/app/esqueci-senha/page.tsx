import type { Metadata } from 'next';
import { ForgotForm } from './forgot-form';

export const metadata: Metadata = { title: 'Esqueci minha senha' };

export default function EsqueciSenhaPage() {
  return <ForgotForm />;
}
