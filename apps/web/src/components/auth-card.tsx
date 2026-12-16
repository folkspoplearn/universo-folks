import Link from 'next/link';
import { Card } from './ui';
import { LegalFooter } from './legal/legal-doc';
import { PlanetOrb } from './planet';

/** Moldura das telas de conta: entrar, criar conta, esqueci a senha, nova senha e convite. */
export function AuthCard({ title, subtitle, children, footer }: { title?: string; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/entrar" aria-label="Ir para a tela de entrar"><PlanetOrb size={84} visual={{ colors: ['#9b7bff', '#1a1240', '#ffffff'], ring: true }} /></Link>
          <h1 className="mt-4 text-3xl font-extrabold">{title ?? <>Universo <span className="text-amber">Folks</span></>}</h1>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        <Card className="p-6">{children}</Card>
        {footer && <div className="mt-5 text-center text-sm text-muted">{footer}</div>}
        <LegalFooter />
      </div>
    </main>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-xl bg-red/10 px-3 py-2 text-sm font-bold text-red">{children}</p>;
}
