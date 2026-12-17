import type { Board, Token } from '@folks/shared';
import { cx } from './ui';

/** Desenho do conteúdo (já com as próprias cores), na largura pedida. */
export function Drawing({ svg, w, ratio = 1, label, faded }: { svg: string; w: number; ratio?: number; label?: string; faded?: boolean }) {
  return <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cx('block max-w-full [&_svg]:h-full [&_svg]:w-full', faded && 'opacity-25 grayscale')} style={{ width: w, aspectRatio: `1 / ${ratio}` }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Figura (com o nome para o leitor de tela) ou texto. */
export function TokenView({ t, size = 88 }: { t: Token; size?: number }) {
  if (!t.svg) return <span className="min-w-0 break-words">{t.text}</span>;
  return <span className="flex items-end justify-center" style={{ width: size, height: size }}><Drawing svg={t.svg} w={size * Math.min(t.scale ?? 1, 1.1)} label={t.text} /></span>;
}

const LOOK = {
  plain: 'text-center text-2xl font-extrabold',
  card: 'mx-auto w-fit rounded-2xl bg-white px-5 py-3 text-center text-2xl font-extrabold text-[#1d2433]',
  paper: 'mx-auto w-fit min-w-48 rounded-xl bg-[#fff8d6] px-5 py-4 text-lg font-extrabold leading-relaxed text-[#3b2300]',
  op: 'text-3xl font-extrabold text-amber',
  small: 'text-center text-xs font-extrabold text-muted',
  big: 'text-center text-7xl font-extrabold text-amber',
};
const BALLOON = { talk: 'rounded-2xl border-2 border-[#1d2433]', think: 'rounded-[28px] border-2 border-dotted border-[#1d2433]', shout: 'rounded-sm border-4 border-double border-[#c4261d]' };
const BALLOON_NAME = { talk: 'fala', think: 'pensamento', shout: 'grito' };
const NEST = ['border-blue', 'border-amber', 'border-green'];

/** Quadro da pergunta (Escola): as caixas vêm prontas do pacote compartilhado (board.ts). */
export function BoardView({ b }: { b: Board }) {
  switch (b.t) {
    case 'svg': return <div className="flex justify-center"><Drawing svg={b.svg} w={b.w} ratio={b.ratio} label={b.label} faded={b.faded} /></div>;
    case 'text': return <p className={cx('whitespace-pre-line break-words', LOOK[b.look])}>{b.text}</p>;
    case 'col': return <div className="flex flex-col items-center gap-3">{b.items.map((x, k) => <BoardView key={k} b={x} />)}</div>;
    case 'row': return <div className="flex flex-wrap items-center justify-center gap-3">{b.items.map((x, k) => <BoardView key={k} b={x} />)}</div>;
    case 'group': return <div className="rounded-2xl border-2 border-dashed border-line bg-white/5 p-2">{b.items.map((x, k) => <BoardView key={k} b={x} />)}</div>;
    case 'grid':
      return (
        <div className="mx-auto grid w-fit gap-1" style={{ gridTemplateColumns: `repeat(${b.cols}, ${b.cell}px)` }}>
          {b.items.map((x, k) => <div key={k} className={cx('flex items-center justify-center', b.lined && 'rounded-lg bg-blue/10', b.marks?.includes(k) && 'bg-amber/25')} style={{ minHeight: b.lined ? b.cell : undefined }}>{x && <BoardView b={x.t === 'svg' ? { ...x, w: b.cell } : x} />}</div>)}
        </div>
      );
    case 'bars':
      return (
        <figure className="mx-auto w-fit max-w-full rounded-2xl bg-white px-5 py-3 text-[#1d2433]">
          {b.title && <figcaption className="mb-2 text-center text-sm font-extrabold">{b.title}</figcaption>}
          <div className="flex items-end justify-center gap-5">
            {b.bars.map((x, k) => (
              <div key={k} className="flex flex-col items-center">
                <div className="flex h-32 flex-col items-center justify-end"><b>{x.value}</b><span className="block w-9 rounded-t-md bg-[#3d8bff]" style={{ height: `${x.pct * 0.8}%` }} /></div>
                <div className="mt-1 border-t-2 border-[#1d2433] pt-1">{x.icon && <BoardView b={x.icon} />}</div>
              </div>
            ))}
          </div>
        </figure>
      );
    case 'legend': return <ul className="mx-auto flex w-fit flex-wrap justify-center gap-3 rounded-2xl bg-white px-4 py-2.5 font-extrabold text-[#1d2433]">{b.items.map((x, k) => <li key={k} className="flex items-center gap-1.5">{x.color && <span className="h-4 w-5 rounded" style={{ background: x.color }} />}{x.text}</li>)}</ul>;
    case 'table': return <table className="mx-auto font-extrabold"><tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j} className="border border-line px-4 py-1.5">{c}</td>)}</tr>)}</tbody></table>;
    case 'color': return <div className="mx-auto h-24 w-24 rounded-2xl border-4 border-white" style={{ background: b.color }} />;
    case 'comic':
      return (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${b.panels.length}, minmax(0, 1fr))` }}>
          {b.panels.map((p, k) => (
            <div key={k} className="flex min-h-44 flex-col justify-between gap-2 overflow-hidden rounded-xl border-2 border-[#1d2433] bg-[#dff1ff] text-[#1d2433]">
              {p.caption && <p className="bg-[#ffd23d] px-1 py-0.5 text-center text-[11px] font-extrabold">{p.caption}</p>}
              {p.balloon && <p className={cx('mx-1 mt-1 break-words px-2 py-1.5 text-center font-extrabold', BALLOON[p.shape], p.blank ? 'bg-[#ffe08a] text-xl' : 'bg-white text-xs sm:text-sm')}><span className="sr-only">{BALLOON_NAME[p.shape]}: </span>{p.balloon}</p>}
              {p.sound && <p className="-rotate-6 text-center text-lg font-black text-[#c4261d]">{p.sound}</p>}
              <div className="mt-auto flex items-end justify-center">{p.who.map((t, j) => <TokenView key={j} t={t} size={p.who.length > 1 ? 48 : 68} />)}</div>
            </div>
          ))}
        </div>
      );
    case 'nest': {
      const level = (k: number): React.ReactNode => (k >= b.names.length ? null : <div className={cx('rounded-2xl border-2 p-2', NEST[k % 3], k === b.on && 'bg-white/15')}><b>{b.names[k]}</b>{k + 1 < b.names.length && <div className="mt-1.5">{level(k + 1)}</div>}</div>);
      return <div className="mx-auto max-w-72 text-center">{level(0)}</div>;
    }
  }
}
