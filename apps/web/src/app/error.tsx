'use client';

/** Falha inesperada numa tela: mensagem em português e nova tentativa, em vez da tela padrão do Next. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <div className="text-5xl" aria-hidden>🛰️</div>
        <h1 className="mt-4 text-2xl font-extrabold">Algo deu errado nesta tela</h1>
        <p className="mt-2 text-muted">Sua conta e seu progresso estão a salvo.</p>
        <button onClick={reset} className="mt-5 rounded-2xl border border-line px-5 py-3 font-extrabold hover:border-amber">Tentar de novo</button>
      </div>
    </main>
  );
}
