import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <div className="text-5xl" aria-hidden>🪐</div>
        <h1 className="mt-4 text-2xl font-extrabold">Página não encontrada</h1>
        <p className="mt-2 text-muted">O endereço está errado ou a página mudou de lugar.</p>
        <Link href="/" className="mt-5 inline-block font-extrabold text-amber">Ir para o início</Link>
      </div>
    </main>
  );
}
