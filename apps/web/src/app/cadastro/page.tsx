import type { Metadata } from 'next';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Criar conta grátis' };

export default function CadastroPage() {
  return <RegisterForm />;
}
