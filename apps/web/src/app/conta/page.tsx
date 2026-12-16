import type { Metadata } from 'next';
import { Account } from './account';

export const metadata: Metadata = { title: 'Minha conta' };

export default function ContaPage() {
  return <Account />;
}
