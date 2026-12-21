'use client';

import { useEffect, useRef, useState } from 'react';
import {
  addCommand, addPart, addPiece, addToDay, allCounted, burnLamp, checkDay, checkPassword, checkPixels, circuitBoard, circuitText, clearSlot, DIRS, dropIn, dropPiece, flipSwitch, mazeCells, moveSim, nextCount, nextMaze, nextPassword, nextPixel, nextSpot, paint, PARTS, PASSWORD_MAX, passwordStrength,
  pickCount, pickFile, runMaze, screensIn, setParallel, simResult, startCircuit, startCount, startDay, startDesk, startMaze, startMemory, startPassword, startPixel, startSim, startSpot, storedIn, tapSpot, tapThing, turnCard, undoCommand, walkMaze, withoutMarks, wrongPixel,
  type Cell, type CircuitActivity, type CountActivity, type DayActivity, type DeskActivity, type Dir, type GameNote, type GameState, type MazeActivity, type MazeRun, type MemoryActivity, type PasswordActivity, type PixelActivity, type SchoolGame, type SimActivity, type SpotActivity,
} from '@folks/shared';
import { Button, cx } from './ui';
import { Note, option, RoundHeader, useVoice, type P } from './activity-ui';
import { BoardView, Drawing, TokenView } from './board';

/** Jogos da Escola. As regras vêm prontas do pacote compartilhado (school-games.ts). */
export function SchoolGamePlayer({ a, onEnd }: P<SchoolGame>) {
  switch (a.kind) {
    case 'spot': return <Spot a={a} onEnd={onEnd} />;
    case 'maze': return <Maze a={a} onEnd={onEnd} />;
    case 'memory': return <Memory a={a} onEnd={onEnd} />;
    case 'count': return <Count a={a} onEnd={onEnd} />;
    case 'desk': return <Desk a={a} onEnd={onEnd} />;
    case 'day': return <Day a={a} onEnd={onEnd} />;
    case 'password': return <Password a={a} onEnd={onEnd} />;
    case 'pixel': return <Pixel a={a} onEnd={onEnd} />;
    case 'circuit': return <Circuit a={a} onEnd={onEnd} />;
    case 'sim': return <Sim a={a} onEnd={onEnd} />;
  }
}

/** Guarda o estado, avisa uma vez só quando o jogo chega ao fim e, na aula narrada, fala a rodada e o retorno (ou `word`). */
function useGame<S extends GameState>(a: SchoolGame, start: () => S, onEnd: (ok: boolean) => void): [S, (n: S, word?: string) => void] {
  const [s, setS] = useState(start);
  const r = 'r' in s && typeof s.r === 'number' ? s.r : 0;
  const speak = useVoice(String(r), 'rounds' in a ? a.rounds[r].say : a.say ?? '');
  return [s, (n, word) => {
    setS(n);
    const say = n.note && n.note !== s.note ? (n.note.say ?? n.note.text) : word;
    if (say && n !== s) speak(say);
    if (n.done && !s.done) onEnd(true);
  }];
}
const Feedback = ({ note, title }: { note: GameNote | null; title?: string }) => note && <Note tone={note.ok ? 'g' : 'b'} title={note.ok ? (title ?? 'Isso!') : 'Ainda não'}>{note.text}</Note>;
const Ask = ({ children }: { children: string }) => <p className="mt-2 text-lg font-bold">{withoutMarks(children)}</p>;
const Next = ({ show, onClick }: { show: boolean; onClick: () => void }) => show && <Button className="mt-4" onClick={onClick}>Próximo</Button>;
const card = 'border-line bg-bg-2 enabled:hover:border-amber/50';

function Spot({ a, onEnd }: P<SpotActivity>) {
  const [s, set] = useGame(a, startSpot, onEnd);
  const r = a.rounds[s.r];
  return (
    <div>
      <RoundHeader title="Toque no desenho" i={s.r} n={a.rounds.length} />
      {r.word && <p className="mx-auto mt-3 w-fit rounded-2xl bg-white px-5 py-2 text-2xl font-extrabold text-[#1d2433]">{r.word}</p>}
      <p className="mt-2 text-center text-lg font-bold">{r.ask}</p>
      <div className="relative mx-auto mt-3 w-full" style={{ maxWidth: a.w > a.h ? 440 : 300 }}>
        <div className="overflow-hidden rounded-2xl"><Drawing svg={a.svg} w={a.w > a.h ? 440 : 300} ratio={a.h / a.w} /></div>
        {a.spots.map((p, k) => (
          <button key={k} aria-label={p.name} disabled={s.hit} onClick={() => set(tapSpot(a, s, k))} className="absolute flex items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-amber"
            style={{ left: `${((p.x - p.r) / a.w) * 100}%`, top: `${((p.y - p.r) / a.h) * 100}%`, width: `${((p.r * 2) / a.w) * 100}%`, aspectRatio: 1 }}>
            {s.found.includes(p.id) && <span aria-hidden className="text-2xl text-[#ffe14d] [text-shadow:0_0_3px_#7a4b00,0_0_3px_#7a4b00]">★</span>}
          </button>
        ))}
      </div>
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onClick={() => set(nextSpot(s))} />
    </div>
  );
}

const PAD: Dir[] = ['L', 'U', 'D', 'R'];
function Maze({ a, onEnd }: P<MazeActivity>) {
  const [s, set] = useGame(a, () => startMaze(a), onEnd);
  const [run, setRun] = useState<(MazeRun & { i: number }) | null>(null);
  const r = a.rounds[s.r];
  const finish = useRef(set);
  useEffect(() => { finish.current = set; });
  // o robô anda uma casa por vez; no fim, vale o resultado que a regra já calculou
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => {
      if (run.i < run.path.length - 1) setRun({ ...run, i: run.i + 1 });
      else { setRun(null); finish.current(run.state); }
    }, 420);
    return () => clearTimeout(t);
  }, [run]);
  const pos: Cell = run ? run.path[run.i] : s.pos;
  const busy = !!run || s.hit;
  return (
    <div>
      <RoundHeader title={a.program ? 'Programe o robô' : 'Ache o caminho'} i={s.r} n={a.rounds.length} />
      <Ask>{r.say}</Ask>
      <div role="img" aria-label={`Tabuleiro: ${mazeCells(r, pos).filter((c) => c.token).map((c) => c.label).join('; ')}`} className="mx-auto mt-4 grid w-full gap-1" style={{ maxWidth: r.w * 64, gridTemplateColumns: `repeat(${r.w}, 1fr)` }}>
        {mazeCells(r, pos, run ? run.path.slice(0, run.i + 1) : []).map((c, k) => (
          <div key={k} className={cx('flex aspect-square items-center justify-center rounded-lg p-1', c.goal ? 'bg-amber/25' : c.trail ? 'bg-green/25' : 'bg-blue/10')}>{c.token?.svg && <Drawing svg={c.token.svg} w={54} />}</div>
        ))}
      </div>
      {a.program && (
        <div aria-live="polite" className="mx-auto mt-4 flex min-h-12 max-w-sm flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-white/5 p-2">
          {s.cmds.length ? s.cmds.map((c, k) => <b key={k} aria-label={DIRS[c].name} className={cx('flex h-8 w-8 items-center justify-center rounded-lg', run?.i === k + 1 ? 'bg-amber text-[#3b2300]' : 'bg-white/10')}>{DIRS[c].arrow}</b>) : <span className="text-sm text-muted">Toque nas setas para dar os comandos</span>}
        </div>
      )}
      <div className="mt-4 flex justify-center gap-2">
        {PAD.map((d) => <button key={d} aria-label={DIRS[d].name} disabled={busy || (a.program && s.cmds.length >= r.max)} onClick={() => set(a.program ? addCommand(a, s, d) : walkMaze(a, s, d))} className={cx(option, card, 'h-14 w-14 px-0 text-2xl disabled:opacity-40')}>{DIRS[d].arrow}</button>)}
      </div>
      {a.program && !s.hit && (
        <div className="mt-3 flex justify-center gap-2">
          <Button variant="ghost" disabled={busy || !s.cmds.length} onClick={() => set(undoCommand(a, s))}>Apagar</Button>
          <Button disabled={busy || !s.cmds.length} onClick={() => { const n = runMaze(a, s); setRun({ ...n, i: 0 }); }}>Rodar</Button>
        </div>
      )}
      {!run && <Feedback note={s.note} />}
      <Next show={s.hit && !s.done} onClick={() => set(nextMaze(a, s))} />
    </div>
  );
}

function Memory({ a, onEnd }: P<MemoryActivity>) {
  const [s, set] = useGame(a, startMemory, onEnd);
  return (
    <div>
      <RoundHeader title="Jogo da memória" i={0} n={1} />
      <Ask>Ache a letra e a figura que começa com ela.</Ask>
      <div className="mx-auto mt-4 grid max-w-md grid-cols-4 gap-2">
        {a.cards.map((c, k) => {
          const got = s.found.includes(c.p);
          const up = got || s.open.includes(k);
          return <button key={k} disabled={got} aria-label={up ? c.t.text : `Carta ${k + 1}, virada`} onClick={() => set(turnCard(a, s, k), c.say)} className={cx('flex aspect-square items-center justify-center rounded-2xl border-2 text-3xl font-extrabold transition', got ? 'border-green bg-green/15' : up ? 'border-amber bg-amber/10' : 'border-line bg-blue/20 hover:border-amber/50')}>{up ? <TokenView t={c.t} size={64} /> : <span aria-hidden className="text-muted">?</span>}</button>;
        })}
      </div>
      <p className="mt-3 text-center text-sm text-muted">{s.found.length} de {a.pairs} pares</p>
      <Feedback note={s.note} />
    </div>
  );
}

function Count({ a, onEnd }: P<CountActivity>) {
  const [s, set] = useGame(a, startCount, onEnd);
  const r = a.rounds[s.r];
  const all = allCounted(a, s);
  return (
    <div>
      <RoundHeader title="Toque e conte" i={s.r} n={a.rounds.length} />
      <Ask>{all ? 'Quantos são?' : 'Toque em cada figura para contar.'}</Ask>
      <div className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2">
        {Array.from({ length: r.n }, (_, k) => {
          const at = s.tapped.indexOf(k) + 1;
          return <button key={k} disabled={at > 0} aria-label={at ? `${r.token.text}, número ${at}` : `${r.token.text} para contar`} onClick={() => { const n = tapThing(s, k); set(n, allCounted(a, n) ? `${n.tapped.length}. Quantos são?` : String(n.tapped.length)); }} className={cx('relative rounded-2xl border-2 p-1.5', at ? 'border-green bg-green/10' : 'border-line bg-bg-2 hover:border-amber/50')}><TokenView t={r.token} size={62} />{at > 0 && <b aria-hidden className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-amber text-sm text-[#3b2300]">{at}</b>}</button>;
        })}
      </div>
      {all ? (
        <div className="mt-5 grid grid-cols-3 gap-2">
          {r.options.map((v) => <button key={v} disabled={s.hit || s.wrong.includes(v)} onClick={() => set(pickCount(a, s, v))} className={cx(option, 'text-2xl', s.hit && v === r.n ? 'border-green bg-green/15' : s.wrong.includes(v) ? 'border-red/60 bg-red/10' : card, s.hit && v !== r.n && 'opacity-40')}>{v}</button>)}
        </div>
      ) : <p className="mt-3 text-center text-sm text-muted">{s.tapped.length} de {r.n}</p>}
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onClick={() => set(nextCount(s))} />
    </div>
  );
}

function Desk({ a, onEnd }: P<DeskActivity>) {
  const [s, set] = useGame(a, startDesk, onEnd);
  return (
    <div>
      <RoundHeader title={a.title} i={0} n={1} />
      <Ask>{a.say}</Ask>
      <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${a.folders.length}, minmax(0, 1fr))` }}>
        {a.folders.map((f, k) => (
          <button key={k} disabled={s.done} onClick={() => set(dropIn(a, s, k))} className={cx(option, 'flex flex-col items-center gap-1 px-1 text-center text-sm', s.wrong === k ? 'border-red/60 bg-red/10' : s.sel !== null ? 'border-dashed border-amber bg-amber/10' : card)}>
            <TokenView t={f.token} size={58} /><span className="max-w-full break-words">{f.name}</span><span className="text-xs text-muted">{storedIn(a, s, k)}</span>
          </button>
        ))}
      </div>
      {!s.done && (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/5 p-3 sm:grid-cols-4">
          {a.files.map((f, k) => !s.placed.includes(k) && <button key={k} aria-pressed={s.sel === k} onClick={() => set(pickFile(s, k), `${f.name}. Agora toque no lugar certo.`)} className={cx(option, 'flex flex-col items-center gap-1 px-1 py-2 text-center text-sm', s.sel === k ? 'border-amber bg-amber/20' : card)}><TokenView t={f.token} size={48} /><span className="max-w-full break-words">{f.name}</span></button>)}
        </div>
      )}
      <Feedback note={s.note} title={s.done ? a.end.title : undefined} />
    </div>
  );
}

function Day({ a, onEnd }: P<DayActivity>) {
  const [s, set] = useGame(a, () => startDay(a), onEnd);
  const full = !s.day.includes(null);
  return (
    <div>
      <RoundHeader title="Monte o seu dia" i={0} n={1} />
      <Ask>{a.say}</Ask>
      <p className="mt-2 text-center text-sm font-bold text-muted">Telas: {screensIn(a, s)} de no máximo {a.max}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {s.day.map((c, k) => (
          <button key={k} disabled={c === null || s.done} aria-label={`${a.slots[k]}: ${c === null ? 'vazio' : `${a.chips[c].token.text}, tocar para tirar`}`} onClick={() => set(clearSlot(s, k))} className={cx('flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-1', c === null ? 'border-dashed border-line' : s.over.includes(k) ? 'border-red bg-red/15' : s.done ? 'border-green bg-green/10' : 'border-line bg-white/5')}>
            <span className="text-[11px] font-extrabold text-muted">{a.slots[k]}</span>{c === null ? <span className="text-xs text-dim">vazio</span> : <TokenView t={a.chips[c].token} size={50} />}
          </button>
        ))}
      </div>
      {!s.done && (
        <>
          <div className="mt-4 grid grid-cols-4 gap-2">{a.chips.map((c, k) => <button key={k} disabled={full} onClick={() => set(addToDay(s, k), c.token.text)} className={cx(option, card, 'flex justify-center px-1 py-2 disabled:opacity-40')}><TokenView t={c.token} size={50} /></button>)}</div>
          <Button className="mt-4" disabled={!full} onClick={() => set(checkDay(a, s))}>Ver meu dia</Button>
        </>
      )}
      <Feedback note={s.note} title={s.done ? a.end.title : undefined} />
    </div>
  );
}

const LEVEL = ['bg-white/10', 'bg-red', 'bg-amber', 'bg-green', 'bg-green'];
function Password({ a, onEnd }: P<PasswordActivity>) {
  const [s, set] = useGame(a, startPassword, onEnd);
  const r = a.rounds[s.r];
  const p = passwordStrength(a, s);
  return (
    <div>
      <RoundHeader title="Senha forte" i={s.r} n={a.rounds.length} />
      <Ask>{r.say}</Ask>
      <div aria-label="Sua senha" className="mt-4 flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-bg-2 px-3 py-2">
        {s.picked.length ? s.picked.map((k) => <button key={k} disabled={s.hit} aria-label={`Tirar ${r.chips[k].text}`} onClick={() => set(dropPiece(s, k))} className="rounded-lg bg-amber/20 px-2 py-1 font-mono text-lg font-extrabold">{r.chips[k].text}</button>) : <span className="text-sm text-muted">Toque nos pedaços</span>}
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-4 gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className={cx('h-2.5 rounded-full', n <= p.level ? LEVEL[p.level] : 'bg-white/10')} />)}</div>
      <p aria-live="polite" className="mt-1 text-center text-sm font-extrabold">{p.label}</p>
      {!s.hit && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">{r.chips.map((c, k) => !s.picked.includes(k) && <button key={k} disabled={s.picked.length >= PASSWORD_MAX} onClick={() => set(addPiece(s, k), c.say)} className={cx(option, card, 'disabled:opacity-40')}>{c.text}</button>)}</div>
          <p className="mt-2 text-xs text-dim">Toque num pedaço da senha para tirar. No máximo {PASSWORD_MAX}.</p>
          <Button className="mt-3" disabled={!s.picked.length} onClick={() => set(checkPassword(a, s))}>Pronto</Button>
        </>
      )}
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onClick={() => set(nextPassword(s))} />
    </div>
  );
}

function Pixel({ a, onEnd }: P<PixelActivity>) {
  const [s, set] = useGame(a, startPixel, onEnd);
  const r = a.rounds[s.r];
  const w = r.code[0].length;
  return (
    <div>
      <RoundHeader title="Imagem em código" i={s.r} n={a.rounds.length} />
      <Ask>{r.say}</Ask>
      <p className="mt-2 text-center text-sm text-muted"><b className="text-ink">1</b> = pinte · <b className="text-ink">0</b> = deixe branco</p>
      <div className="mx-auto mt-3 flex w-full max-w-sm flex-col gap-1">
        {r.code.map((line, y) => (
          <div key={y} className="flex items-center gap-1">
            <code className={cx('mr-2 w-24 shrink-0 text-center text-lg font-extrabold tracking-widest', s.row === y ? 'text-red' : 'text-blue')}>{line}</code>
            {[...line].map((_, x) => {
              const k = y * w + x;
              const on = s.on.includes(k);
              return <button key={x} disabled={s.hit} aria-pressed={on} aria-label={`linha ${y + 1}, quadrado ${x + 1}`} onClick={() => set(paint(s, k))} className={cx('aspect-square flex-1 rounded-md', on ? 'bg-[#1f55c9]' : 'bg-[#f1f5f9]', wrongPixel(r, s, k) && 'outline-3 outline-red')} />;
            })}
          </div>
        ))}
      </div>
      {!s.hit && <Button className="mt-4" onClick={() => set(checkPixels(a, s))}>Conferir</Button>}
      <Feedback note={s.note} title={s.hit ? `${r.name}!` : undefined} />
      <Next show={s.hit && !s.done} onClick={() => set(nextPixel(s))} />
    </div>
  );
}

function Circuit({ a, onEnd }: P<CircuitActivity>) {
  const [s, set] = useGame(a, startCircuit, onEnd);
  return (
    <div>
      <RoundHeader title={a.two ? 'Compare as ligações' : 'Monte o circuito'} i={0} n={1} />
      {a.two && <div className="mt-3 grid grid-cols-2 gap-2">{[false, true].map((p) => <button key={String(p)} aria-pressed={s.parallel === p} onClick={() => set(setParallel(s, p))} className={cx(option, s.parallel === p ? 'border-amber bg-amber/15' : card)}>{p ? 'Em paralelo' : 'Em série'}</button>)}</div>}
      <div className="mt-3 rounded-2xl bg-white/5 p-3"><BoardView b={circuitBoard(a, s)} /></div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {a.two ? <button onClick={() => set(burnLamp(s))} className={cx(option, card)}>{s.burnt ? 'Trocar a lâmpada 1' : 'Queimar a lâmpada 1'}</button>
          : s.parts.length < PARTS.length ? PARTS.map((p) => !s.parts.includes(p.id) && <button key={p.id} onClick={() => set(addPart(s, p.id))} className={cx(option, card)}>+ {p.name}</button>)
            : <button onClick={() => set(flipSwitch(s))} className={cx(option, card)}>{s.closed ? 'Abrir o interruptor' : 'Fechar o interruptor'}</button>}
      </div>
      <Note tone={!a.two && s.done && s.closed ? 'g' : 'info'}>{circuitText(a, s)}</Note>
      {a.two && <p className="mt-2 text-sm text-muted">Com a lâmpada 1 queimada: em série {s.tested.includes('s') ? '✓ testado' : 'falta testar'} · em paralelo {s.tested.includes('p') ? '✓ testado' : 'falta testar'}</p>}
    </div>
  );
}

function Sim({ a, onEnd }: P<SimActivity>) {
  const [s, set] = useGame(a, () => startSim(a), onEnd);
  const r = simResult(a, s);
  return (
    <div>
      <RoundHeader title="Simulador" i={0} n={1} />
      <Ask>{a.say}</Ask>
      <div className="mt-3 rounded-2xl bg-white/5 p-4">
        <div className="text-sm text-muted">{r.title}</div>
        <div aria-live="polite" className={cx('text-3xl font-extrabold', { g: 'text-green', m: 'text-amber', b: 'text-red' }[r.tone])}>{r.big}</div>
        <p className="mt-1 text-sm">{r.text}</p>
        <div className="mt-3 flex flex-col gap-2">{r.bars.map((b, k) => <div key={k} className="text-sm"><div className="flex justify-between gap-3"><span>{b.label}</span><b>{b.value}</b></div><div aria-hidden className="mt-1 h-2.5 rounded-full bg-white/10"><div className={cx('h-full rounded-full transition-all', k ? 'bg-blue' : 'bg-amber')} style={{ width: `${Math.max(1, b.pct)}%` }} /></div></div>)}</div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {a.controls.map((c, k) => (
          <div key={c.label} className="flex items-center gap-3 rounded-2xl border border-line bg-bg-2 p-2">
            <button aria-label={`Diminuir: ${c.label}`} disabled={s.at[k] === 0} onClick={() => set(moveSim(a, s, k, -1))} className="h-11 w-11 shrink-0 rounded-xl bg-white/10 text-2xl font-extrabold disabled:opacity-30">−</button>
            <div className="flex-1 text-center"><div className="text-xs text-muted">{c.label}</div><b aria-live="polite" className="text-lg">{c.stops[s.at[k]].text}</b></div>
            <button aria-label={`Aumentar: ${c.label}`} disabled={s.at[k] === c.stops.length - 1} onClick={() => set(moveSim(a, s, k, 1))} className="h-11 w-11 shrink-0 rounded-xl bg-white/10 text-2xl font-extrabold disabled:opacity-30">+</button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-dim">{a.note}</p>
      <p className="mt-1 text-sm text-muted">{Math.min(s.moves, a.moves)} de {a.moves} ajustes</p>
    </div>
  );
}
