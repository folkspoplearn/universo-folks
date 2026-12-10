import type { Metadata } from 'next';
import { DeleteAccount } from './delete-account';

export const metadata: Metadata = { title: 'Excluir minha conta', description: 'Como excluir a sua conta do Universo Folks e o que acontece com os seus dados.' };

export default function ExcluirContaPage() {
  return <DeleteAccount />;
}
