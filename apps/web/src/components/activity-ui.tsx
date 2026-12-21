import { useContext, useEffect, useState } from 'react';
import { speakable, type Tone } from '@folks/shared';
import { NarratorContext } from '@/lib/narrator';
import { cx } from './ui';

/** onEnd avisa cada vez que a atividade chega ao fim: true = concluída; false = terminou sem atingir a meta (dá para tentar de novo). */
export type P<T> = { a: T; onEnd: (ok: boolean) => void };
export const option = 'rounded-2xl border px-4 py-3 font-bold transition disabled:cursor-default';

export function Note({ tone, title, children }: { tone: Tone | 'info'; title?: string; children?: React.ReactNode }) {
  const c = { g: 'border-green/40 bg-green/10', m: 'border-amber/40 bg-amber/10', b: 'border-red/40 bg-red/10', info: 'border-line bg-white/5' }[tone];
  const t = { g: 'text-green', m: 'text-amber', b: 'text-red', info: 'text-ink' }[tone];
  return (
    <div role="status" className={cx('mt-4 rounded-2xl border px-4 py-3 text-sm', c)}>
      {title && <div className={cx('font-extrabold', t)}>{title}</div>}
      {children && <div className="leading-relaxed">{children}</div>}
    </div>
  );
}
export const RoundHeader = ({ title, i, n }: { title: string; i: number; n: number }) => (
  <div className="flex justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-muted"><span>{title}</span>{n > 1 && <span>{i + 1}/{n}</span>}</div>
);

/**
 * Fala da atividade (aulas narradas da Escola): cada passo novo no modo automático (o primeiro já foi dito
 * pela tela) e o retorno de cada toque. Fora da aula narrada, não faz nada.
 */
export function useVoice(step: string, say: string): (text: string) => void {
  const n = useContext(NarratorContext);
  const [first] = useState(step);
  useEffect(() => {
    if (n?.mode !== 'auto' || step === first || !say) return;
    const t = setTimeout(() => { void n.say(speakable(say)); }, 350);
    return () => clearTimeout(t);
    // fala só quando o passo muda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  return (text) => { if (n?.mode) void n.say(speakable(text)); };
}
