import { characterArt, moodOf, pieSlices, sceneLabel, sheetView, type CharacterMood, type PublicScene, type SceneReaction, type SceneResult, type SheetSpec } from '@folks/shared';
import { cx } from './ui';

/** Personagem do cliente (desenho fixo do pacote compartilhado, nunca HTML vindo do conteúdo). */
function Avatar({ who, mood, small }: { who?: string; mood?: CharacterMood; small?: boolean }) {
  const art = characterArt(who, mood);
  if (!art) return null;
  return <div aria-hidden className={cx('shrink-0 overflow-hidden rounded-2xl bg-purple/25 [&_svg]:h-full [&_svg]:w-full', small ? 'h-14 w-14' : 'h-20 w-20 md:h-24 md:w-24')} dangerouslySetInnerHTML={{ __html: art }} />;
}

function Bubble({ who, mood, label, small, children }: { who?: string; mood?: CharacterMood; label?: string; small?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-3">
      <Avatar who={who} mood={mood} small={small} />
      <div className="min-w-0 flex-1">
        {label && <div className="mb-1 text-xs font-bold text-muted">{label}</div>}
        <p className={cx('rounded-2xl rounded-bl-sm bg-white/10 px-4 py-3 font-bold', small && 'text-sm')}>{children}</p>
      </div>
    </div>
  );
}

/** Antes da resposta: quem fala, o que diz e, no Excel, a planilha do jeito que está. */
export function QuestionScene({ scene }: { scene?: PublicScene }) {
  if (!scene) return null;
  return (
    <div className="mb-5 flex flex-col gap-4">
      <Bubble who={scene.who} label={sceneLabel(scene)}>{scene.says}</Bubble>
      {scene.sheet && <Sheet spec={scene.sheet} />}
    </div>
  );
}

/** Depois da correção: como a conversa seguiu (com a satisfação do cliente) ou a prova na planilha. */
export function SceneOutcome({ scene, result }: { scene?: PublicScene; result?: SceneResult }) {
  if (!scene || !result) return null;
  if (result.kind === 'SHEET') {
    return (
      <div className="mt-3">
        <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-amber">Veja na planilha</div>
        <Sheet spec={result.sheet} />
        {result.caption && <p className="mt-2 text-sm text-muted">{result.caption}</p>}
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-col gap-4">
      {result.chosen && <Reaction title="Como a conversa segue" who={scene.who} r={result.chosen} />}
      {result.best && <Reaction title="O caminho que funciona" who={scene.who} r={result.best} />}
      {result.principle && <p className="rounded-xl bg-amber/10 px-4 py-3 text-sm font-bold text-amber">💡 {result.principle}</p>}
    </div>
  );
}

function Reaction({ title, who, r }: { title: string; who?: string; r: SceneReaction }) {
  return (
    <div>
      <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">{title}</div>
      <p className="mb-2 ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-amber/20 px-4 py-2.5 text-sm font-bold">{r.text}</p>
      {r.reaction && <Bubble who={who} mood={moodOf(r.satisfaction)} small>{r.reaction}</Bubble>}
      {r.satisfaction !== undefined && (
        <div className="mt-2 flex items-center gap-3 text-xs font-bold text-muted">
          <span>Satisfação</span>
          <div role="meter" aria-label="Satisfação do cliente" aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.satisfaction} className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
            <div className={cx('h-full rounded-full', r.satisfaction >= 70 ? 'bg-green' : r.satisfaction >= 45 ? 'bg-amber' : 'bg-red')} style={{ width: `${r.satisfaction}%` }} />
          </div>
          <span>{r.satisfaction}%</span>
        </div>
      )}
      {r.why && <p className="mt-2 text-sm text-muted">{r.why}</p>}
    </div>
  );
}

const MARK = { ok: 'bg-[#c9f2dc]', bad: 'bg-[#ffd3d8]', range: 'bg-[#d6e6ff]' };

/** Planilha só de leitura, clara como a de verdade. Rola para o lado no celular. */
export function Sheet({ spec }: { spec: SheetSpec }) {
  const v = sheetView(spec);
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white text-[#1b1f2a]">
      {v.file && <div className="flex justify-between gap-2 bg-[#107c41] px-3 py-1.5 text-xs font-bold text-white"><span>{v.file.name}</span><span>{v.file.saved ? 'Salvo' : 'Não salvo'}</span></div>}
      {v.formula && <div className="flex gap-3 border-b border-[#d5d9e2] bg-[#f4f6fa] px-3 py-1.5 font-mono text-xs"><b>{v.formula.ref}</b><span className="text-[#7a8296]">fx</span><span className="break-all">{v.formula.text}</span></div>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" aria-label="Planilha">
          <thead>
            <tr>
              <th className="w-8 border border-[#d5d9e2] bg-[#eceff5]" aria-hidden />
              {v.columns.map((c) => <th key={c.letter} scope="col" className="border border-[#d5d9e2] bg-[#eceff5] px-2 py-1 text-xs font-bold text-[#5b6377]" style={{ minWidth: `${c.width * 0.55}rem` }}>{c.letter}</th>)}
            </tr>
          </thead>
          <tbody>
            {v.rows.map((r) => (
              <tr key={r.n}>
                <th scope="row" className="border border-[#d5d9e2] bg-[#eceff5] px-2 text-xs font-bold text-[#5b6377]">{r.n}</th>
                {r.cells.map((c) => (
                  <td key={c.ref} className={cx('whitespace-nowrap border px-2 py-1.5', c.border ? 'border-[#1b1f2a]' : 'border-[#d5d9e2]', c.mark && MARK[c.mark], c.bold && 'font-extrabold', c.big && 'text-base', c.selected && 'outline-2 -outline-offset-2 outline-[#107c41]')} style={{ textAlign: c.align }}>
                    {c.text || ' '}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {v.chart && (
        <figure className="border-t border-[#d5d9e2] p-3">
          {v.chart.title && <figcaption className="mb-2 text-center text-sm font-bold">{v.chart.title}</figcaption>}
          {v.chart.type === 'col' ? (
            <div className="flex h-36 items-end justify-center gap-3">
              {v.chart.items.map((i, k) => (
                <div key={k} className="flex h-full w-14 flex-col items-center justify-end gap-1 text-[11px]">
                  {v.chart!.labels && <span className="font-bold">{i.text}</span>}
                  <div className="w-full rounded-t" style={{ height: `${i.pct * 0.75}%`, background: i.color }} />
                  <span className="max-w-full truncate">{i.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-5">
              <svg viewBox="0 0 100 100" className="h-32 w-32" aria-hidden>{pieSlices(v.chart.items).map((s, k) => <path key={k} d={s.d} fill={s.color} stroke="#fff" />)}</svg>
              <ul className="text-xs">{v.chart.items.map((i, k) => <li key={k} className="flex items-center gap-2 py-0.5"><span className="h-3 w-3 rounded-sm" style={{ background: i.color }} />{i.label}{v.chart!.labels && <b>{Math.round(i.share * 100)}%</b>}</li>)}</ul>
            </div>
          )}
        </figure>
      )}
      {v.notes.length > 0 && <div className="border-t border-[#d5d9e2] bg-[#f4f6fa] px-3 py-1 text-xs text-[#5b6377]">{v.notes.join(' · ')}</div>}
    </div>
  );
}
