'use client';

import { useEffect, useRef, useState } from 'react';
import {
  answerDialog, builtText, checkActivityOf, choiceSpeech, choiceSettled, dialogEnd, kanbanFinished, lineHint, lineRoundDone, metersOf, moodOf, moveCard, nextChoice, nextLine, nextPairs, orderFinished, pairsRoundDone, pickChoice, placePiece,
  listenSound, startChoices, startDialog, startKanban, startLine, startOrder, startPairs, tapLine, tapPair, withoutMarks, wordsRight,
  type Activity, type BreatheActivity, type ChoicesActivity, type ChoiceStep, type CluesActivity, type DialogActivity, type FlipActivity, type KanbanActivity, type LineActivity, type ListenActivity, type OrderActivity, type PairsActivity, type ReflectActivity, type StepsActivity, type Tone, type WordsActivity,
} from '@folks/shared';
import { Button, Progress, cx } from './ui';
import { Bubble } from './scene';
import { SheetPlayer } from './sheet-activity';
import { BoardView, TokenView } from './board';
import { Note, option, useVoice, type P } from './activity-ui';
import { SchoolGamePlayer } from './school-games';
import { LiveSim, Scene } from './live-activity';
import { canSpeak, speak, speakIn, stopSpeaking } from '@/lib/speak';

export { Note };

/** Atividade da tela ou simulador da prática. A regra vem pronta do pacote compartilhado (activity.ts). */
export function ActivityPlayer({ activity, onEnd }: { activity: Activity; onEnd: (ok: boolean) => void }) {
  switch (activity.kind) {
    case 'choices': return <Choices a={activity} onEnd={onEnd} />;
    case 'dialog': return <Dialog a={activity} onEnd={onEnd} />;
    case 'order': return <Order a={activity} onEnd={onEnd} />;
    case 'words': return <Words a={activity} onEnd={onEnd} />;
    case 'flip': return <Flip a={activity} onEnd={onEnd} />;
    case 'steps': return <Steps a={activity} onEnd={onEnd} />;
    case 'breathe': return <Breathe a={activity} onEnd={onEnd} />;
    case 'reflect': return <Reflect a={activity} onEnd={onEnd} />;
    case 'scene': return <Scene a={activity} onEnd={onEnd} />;
    case 'live-sim': return <LiveSim a={activity} onEnd={onEnd} />;
    case 'kanban': return <Kanban a={activity} onEnd={onEnd} />;
    case 'line': return <Line a={activity} onEnd={onEnd} />;
    case 'pairs': return <Pairs a={activity} onEnd={onEnd} />;
    case 'sheet': return <SheetPlayer task={activity.task} onEnd={onEnd} />;
    case 'listen': return <Listen a={activity} onEnd={onEnd} />;
    case 'clues': return <Clues a={activity} onEnd={onEnd} />;
    default: return <SchoolGamePlayer a={activity} onEnd={onEnd} />;
  }
}

/**
 * "Confere rapidinho" (vwCheck do protótipo): pergunta solta da tela ou do vídeo, corrigida na hora e sem nota.
 * Pergunta de escolha usa o visual do protótipo (.vwchk, .vwopt, .vwwhy); os outros tipos (ligar, ordenar...)
 * usam a atividade de sempre dentro do mesmo quadro.
 */
export function QuickCheck({ check, onEnd }: { check: ReturnType<typeof checkActivityOf>; onEnd: (ok: boolean) => void }) {
  if (!check) return null;
  const a = check.activity;
  const simple = a.kind === 'choices' && a.mode === 'right' && a.steps.length === 1 && !a.steps[0].board && !a.steps[0].message && !a.steps[0].item && !a.steps[0].options.some((o) => o.board || o.token);
  return (
    <section className="vwchk" aria-label="Confere rapidinho">
      <span className="eyebrow">Confere rapidinho</span>
      {check.prompt && <h3>{check.prompt}</h3>}
      {simple ? <VwChoices a={a as ChoicesActivity} onEnd={onEnd} /> : <ActivityPlayer activity={a} onEnd={onEnd} />}
    </section>
  );
}

/** As opções do "Confere rapidinho": a errada fica marcada com o porquê e dá para tentar de novo; a certa fecha. */
function VwChoices({ a, onEnd }: P<ChoicesActivity>) {
  const [s, setS] = useState(startChoices);
  const step = a.steps[0];
  const settled = choiceSettled(a, s);
  const chosen = s.picked === null ? null : step.options[s.picked];
  function pick(k: number) {
    const p = pickChoice(a, s, k);
    setS(p);
    if (choiceSettled(a, p) && !settled) onEnd(true);
  }
  return (
    <>
      {step.options.map((o, k) => {
        const wrong = s.tried.includes(k);
        return <button key={k} className={cx('vwopt', settled && s.picked === k && 'ok', wrong && 'no')} disabled={wrong || settled} onClick={() => pick(k)}>{o.text}</button>;
      })}
      {chosen && (settled
        ? <div className="vwwhy ok" role="status"><b>Isso!</b> {chosen.why ?? step.after}</div>
        : <div className="vwwhy no" role="status"><b>Não é isso.</b> {chosen.why ?? 'Leia de novo e tente outra.'}</div>)}
    </>
  );
}

const Again = ({ onClick }: { onClick: () => void }) => <Button variant="ghost" className="mt-4" onClick={onClick}>Tentar de novo</Button>;

function Choices({ a, onEnd }: P<ChoicesActivity>) {
  const [s, setS] = useState(startChoices);
  const step = a.steps[s.i];
  const settled = choiceSettled(a, s);
  const meters = metersOf(a, s);
  const built = builtText(a, s);
  const last = s.i === a.steps.length - 1;
  const chosen = s.picked === null ? null : step.options[s.picked];
  // sem próximo passo nem fechamento para mostrar: termina junto com a resposta certa
  const closes = last && a.mode === 'right' && !a.win?.text && !a.win?.title;
  function go(next: typeof s) { setS(next); if (next.end) onEnd(next.end === 'won'); }
  const voice = useVoice(String(s.i), step.say ?? '');
  function pick(k: number) { const p = pickChoice(a, s, k); if (p !== s && step.say) voice(choiceSpeech(step.options[k])); if (closes && choiceSettled(a, p) && !s.end) { setS(p); onEnd(true); } else setS(p); }

  if (s.end) {
    const won = s.end === 'won';
    return (
      <div>
        <Meters meters={meters} />
        <Note tone={won ? 'g' : 'm'} title={won ? (a.win?.title ?? 'Muito bem!') : 'Ainda não foi dessa vez'}>{won ? a.win?.text : a.lose}</Note>
        {!won && <Again onClick={() => setS(startChoices())} />}
      </div>
    );
  }
  return (
    <div>
      <Meters meters={meters} />
      <div className="flex items-center justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-muted">
        <span>{step.tag || a.title}</span>{a.steps.length > 1 && <span>{s.i + 1}/{a.steps.length}</span>}
      </div>
      {step.heard && step.heard.length > 0 && <ul className="mt-3 flex flex-col gap-2" aria-label="O que o cliente disse">{step.heard.map((h, k) => <li key={k} className="w-fit rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2 text-sm font-bold">{h}</li>)}</ul>}
      {step.quote && <p className="mt-2 rounded-2xl bg-white/5 px-4 py-3 font-bold italic">{step.quote}</p>}
      {step.message && <Phone m={step.message} reply={settled ? chosen?.text : undefined} />}
      {step.board && <div className="my-4"><BoardView b={settled && step.solved ? step.solved : step.board} /></div>}
      {step.item && <div className={cx('mx-auto my-4 flex w-fit max-w-full items-center justify-center rounded-3xl border border-line bg-white/5 px-6 py-5 text-center text-2xl font-extrabold', settled && 'border-green bg-green/10')}><TokenView t={step.item} size={110} /></div>}
      {step.text && <p className={cx('mt-2 font-bold', step.item ? 'text-center text-muted' : 'text-lg')}>{step.text}</p>}
      {step.before !== undefined && <p className="mt-1 text-sm text-muted">{step.before < 0 ? `Gastou ${-step.before}% da bateria.` : `Recarregou ${step.before}%.`} O que você faz agora?</p>}
      <div className={cx('mt-4 gap-2', step.inline ? 'flex flex-wrap' : 'grid', step.cards && (step.options.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'))}>
        {step.options.map((o, k) => {
          const wrong = s.tried.includes(k);
          const on = s.picked === k;
          const good = on && (a.mode === 'right' ? o.ok : (o.delta ?? 0) > 0 || o.ok);
          return (
            <button key={k} disabled={wrong || settled} aria-pressed={on} onClick={() => pick(k)}
              className={cx(option, step.inline ? cx(!step.flow && 'flex-1', 'text-center') : !step.cards && 'text-left', step.cards && 'flex min-h-20 items-center justify-center text-center text-xl', good ? 'border-green bg-green/15' : wrong || (on && settled) ? 'border-red/60 bg-red/10' : 'border-line bg-bg-2 text-muted enabled:hover:border-amber/50 disabled:opacity-40')}>
              {o.board ? <span role="img" aria-label={o.text}><BoardView b={o.board} /></span> : o.token ? <TokenView t={o.token} size={88} /> : o.text}
            </button>
          );
        })}
      </div>
      {chosen && (
        <Note tone={chosen.ok ? 'g' : 'b'} title={a.mode === 'right' ? (chosen.ok ? 'Isso!' : 'Ainda não. Tente outra.') : chosen.delta !== undefined ? `${chosen.delta > 0 ? '+' : ''}${chosen.delta}` : undefined}>{chosen.why}</Note>
      )}
      {built && <div className="mt-4 rounded-2xl border border-amber/40 bg-amber/10 px-4 py-3">{built.label && <div className="text-xs font-extrabold uppercase text-amber">{built.label}</div>}<p className="font-bold">{built.text}</p></div>}
      {settled && step.after && <p className="mt-3 text-sm text-muted">{step.after}</p>}
      {settled && !closes && <Button className="mt-4" onClick={() => go(nextChoice(a, s))}>{last ? 'Ver como ficou' : (a.nextLabel ?? 'Próximo')}</Button>}
    </div>
  );
}

/** Celular com a mensagem que chegou e, depois de resolver, a resposta. */
function Phone({ m, reply }: { m: NonNullable<ChoiceStep['message']>; reply?: string }) {
  return (
    <div className="mx-auto my-4 w-full max-w-xs rounded-3xl border-4 border-[#374151] bg-[#111827] p-3 text-white">
      <div className="flex items-center gap-2 border-b border-white/10 pb-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#374151] font-extrabold"><TokenView t={m.avatar} size={30} /></span><span className="min-w-0"><b className="block text-sm">{m.from}</b><span className="block text-xs text-[#9ca3af]">{m.sub}</span></span></div>
      <div className="flex flex-col gap-2 py-3">{m.lines.map((l, k) => <p key={k} className="w-fit max-w-[88%] break-words rounded-2xl rounded-bl-sm bg-[#1f2937] px-3 py-2 text-sm">{l}</p>)}{reply && <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm bg-[#166534] px-3 py-2 text-sm">{reply}</p>}</div>
    </div>
  );
}

function Meters({ meters }: { meters: ReturnType<typeof metersOf> }) {
  if (!meters.length) return null;
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-2xl bg-white/5 p-4">
      {meters.map((m) => (
        <div key={m.label}>
          <div className="mb-1 flex justify-between gap-3 text-xs font-bold"><span>{m.label}</span><span className="text-muted">{m.text}{meters.length === 1 && ` · meta ${m.goal}${m.unit}`}</span></div>
          <div role="meter" aria-label={m.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(m.pct)} aria-valuetext={m.text} className="relative h-3 rounded-full bg-white/10">
            <div className={cx('h-full rounded-full transition-all', m.ok ? 'bg-green' : 'bg-amber')} style={{ width: `${m.pct}%` }} />
            {meters.length === 1 && <span aria-hidden className="absolute -top-0.5 h-4 w-0.5 bg-ink" style={{ left: `${m.goal}%` }} />}
          </div>
        </div>
      ))}
    </div>
  );
}

const MOOD: Record<Tone, number> = { g: 90, m: 55, b: 20 };
function Dialog({ a, onEnd }: P<DialogActivity>) {
  const [s, setS] = useState(() => startDialog(a));
  const node = a.nodes[s.node];
  const end = dialogEnd(a, s);
  const prev = s.path[s.path.length - 1];
  function answer(k: number) {
    const n = answerDialog(a, s, k);
    setS(n);
    const e = dialogEnd(a, n);
    if (e) onEnd(e === 'g');
  }
  return (
    <div>
      <p className="mb-4 rounded-2xl bg-white/5 px-4 py-3 text-sm">{a.place && <b className="block text-xs uppercase tracking-wide text-amber">{a.place}</b>}{a.context}</p>
      <div className="flex flex-col gap-3">
        {s.path.slice(0, -1).map((p, k) => (
          <div key={k} className="flex flex-col gap-2 opacity-60">
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2 text-sm">{p.say}</p>
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-amber/20 px-4 py-2 text-sm">{p.option.text}</p>
          </div>
        ))}
        {prev && (
          <>
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2 text-sm">{prev.say}</p>
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-amber/20 px-4 py-2 text-sm font-bold">{prev.option.text}</p>
            <p className={cx('ml-auto max-w-[85%] text-right text-sm font-bold', { g: 'text-green', m: 'text-amber', b: 'text-red' }[prev.option.tone])}>{prev.option.why}</p>
          </>
        )}
        <div aria-live="polite"><Bubble who={a.cast} label={a.label} mood={end ? moodOf(MOOD[end]) : prev ? moodOf(MOOD[prev.option.tone]) : undefined}>{node.say}</Bubble></div>
      </div>
      {end ? (
        <>
          <Note tone={end} title={a.ends[end].title}>{a.ends[end].text}</Note>
          {end !== 'g' && <Again onClick={() => setS(startDialog(a))} />}
        </>
      ) : (
        <div className="mt-5 grid gap-2">
          <div className="text-xs font-extrabold uppercase tracking-wide text-muted">O que você responde?</div>
          {node.options.map((o, k) => <button key={`${s.node}-${k}`} onClick={() => answer(k)} className={cx(option, 'border-line bg-bg-2 text-left hover:border-amber/50')}>{o.text}</button>)}
        </div>
      )}
    </div>
  );
}

function Order({ a, onEnd }: P<OrderActivity>) {
  const [s, setS] = useState(startOrder);
  const done = orderFinished(a, s);
  function tap(k: number) { const n = placePiece(a, s, k); setS(n); if (orderFinished(a, n)) onEnd(true); }
  return (
    <div>
      <p className="text-sm text-muted">{a.sentence ? 'Toque nas palavras na ordem certa.' : 'Toque nos passos na ordem certa.'}</p>
      {s.placed.length > 0 && (
        <ol className={cx('mt-3 flex gap-2', a.sentence ? 'flex-wrap' : 'flex-col')}>
          {s.placed.map((k, i) => <li key={k} className="rounded-xl bg-green/15 px-3 py-2 font-bold">{!a.sentence && <span className="mr-2 text-green">{i + 1}.</span>}{a.pieces[k]}</li>)}
        </ol>
      )}
      {!done && (
        <div className={cx('mt-4 flex gap-2', a.sentence ? 'flex-wrap' : 'flex-col')}>
          {a.pieces.map((p, k) => !s.placed.includes(k) && <button key={k} onClick={() => tap(k)} className={cx(option, 'text-left', s.wrong === k ? 'border-red/60 bg-red/10' : 'border-line bg-bg-2 text-muted hover:border-amber/50')}>{p}</button>)}
        </div>
      )}
      {s.wrong !== null && <Note tone="b" title="Ainda não">{s.placed.length ? 'Pense no que vem logo depois do último.' : 'Esse não é o primeiro.'}</Note>}
      {done && <Note tone="g" title="Na ordem certa!">{a.fb}</Note>}
    </div>
  );
}

/** Tocar na ordem, em rodadas (Escola): palavras, letras ou figuras. */
function Line({ a, onEnd }: P<LineActivity>) {
  const [s, setS] = useState(startLine);
  const r = a.rounds[s.r];
  const done = lineRoundDone(a, s);
  const last = s.r === a.rounds.length - 1;
  const pics = r.answer.some((t) => t.svg);
  const hint = lineHint(a, s);
  const voice = useVoice(String(s.r), r.say);
  function tap(k: number) {
    const n = tapLine(a, s, k);
    if (n.placed === s.placed && n.wrong === s.wrong && s.wrong !== k) return;
    setS(n);
    const end = lineRoundDone(a, n);
    const word = r.pieces[k].text.toLowerCase();
    voice(end ? r.spoken || 'Isso!' : n.wrong === k ? `${word}. ${lineHint(a, n)}` : word);
    if (last && end) onEnd(true);
  }
  const size = pics ? 64 : undefined;
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-muted"><span>Toque na ordem certa</span>{a.rounds.length > 1 && <span>{s.r + 1}/{a.rounds.length}</span>}</div>
      {r.dictation && !done && canSpeak() ? <div className="my-4 flex justify-center"><Button onClick={() => speak(r.dictation!)}>🔊 Ouvir a palavra</Button></div> : r.board && <div className="my-4"><BoardView b={r.board} /></div>}
      <p className="mt-2 text-lg font-bold">{withoutMarks(r.text ?? r.say)}</p>
      <ol aria-label="Sua ordem" className="mt-4 flex flex-wrap gap-2">
        {r.answer.map((t, i) => {
          const on = i < s.placed.length;
          return <li key={i} className={cx('flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 px-3 py-2 text-center font-extrabold', on ? 'border-green bg-green/15' : 'border-dashed border-line text-dim', !on && pics && 'min-h-20 min-w-20')}>{on ? <TokenView t={t} size={size} /> : <span aria-hidden>{i + 1}</span>}</li>;
        })}
      </ol>
      {!done && (
        <div className="mt-5 flex flex-wrap gap-2">
          {r.pieces.map((t, k) => !s.placed.includes(k) && <button key={k} onClick={() => tap(k)} className={cx(option, 'min-w-14 text-center', s.wrong === k ? 'border-red/60 bg-red/10' : 'border-amber/40 bg-bg-2 hover:border-amber')}><TokenView t={t} size={size} /></button>)}
        </div>
      )}
      {hint && <Note tone="b" title="Ainda não">{hint}</Note>}
      {done && <Note tone="g" title="Na ordem certa!">{r.fb}</Note>}
      {done && !last && <Button className="mt-4" onClick={() => setS(nextLine(a, s))}>Próximo</Button>}
    </div>
  );
}

/** Formar pares (Escola): um de cada lado, começando por qualquer um. */
function Pairs({ a, onEnd }: P<PairsActivity>) {
  const [s, setS] = useState(startPairs);
  const r = a.rounds[s.r];
  const done = pairsRoundDone(a, s);
  const last = s.r === a.rounds.length - 1;
  const voice = useVoice(String(s.r), r.say);
  const word = (side: 'left' | 'right', k: number) => { const t = r[side][k].text.toLowerCase(); return side === 'left' && r.english ? `[[${t}]]` : t; };
  function tap(side: 'left' | 'right', k: number) {
    const n = tapPair(a, s, side, k);
    setS(n);
    const end = pairsRoundDone(a, n);
    const made = n.done.length > s.done.length ? n.done[n.done.length - 1] : null;
    if (end) voice(r.spoken || 'Todos os pares!');
    else if (made) voice(`${word('left', made[0])} e ${word('right', made[1])}. Isso!`);
    else if (n.wrong) voice(`${word('left', n.wrong[0])} e ${word('right', n.wrong[1])} não formam par. Tente outro.`);
    else if (n[side] === k) voice(word(side, k));
    if (last && !done && end) onEnd(true);
  }
  const side = (name: 'left' | 'right') => (
    <div className="flex flex-col gap-2" role="group" aria-label={name === 'left' ? 'Primeiro lado' : 'Segundo lado'}>
      {r[name].map((t, k) => {
        const at = s.done.findIndex((d) => d[name === 'left' ? 0 : 1] === k);
        const on = s[name] === k;
        const wrong = s.wrong?.[name === 'left' ? 0 : 1] === k;
        return (
          <button key={k} lang={name === 'left' && r.english ? 'en' : undefined} disabled={at >= 0} aria-pressed={on} onClick={() => tap(name, k)}
            className={cx(option, 'flex min-h-16 flex-1 items-center justify-center gap-2 px-3 text-center', at >= 0 ? 'border-green/50 bg-green/10' : on ? 'border-amber bg-amber/15' : wrong ? 'border-red/60 bg-red/10' : 'border-line bg-bg-2 hover:border-amber/50')}>
            {at >= 0 && <span className="text-xs font-extrabold text-green" aria-label={`par ${at + 1}`}>{at + 1}</span>}<TokenView t={t} size={56} />
          </button>
        );
      })}
    </div>
  );
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs font-extrabold uppercase tracking-wide text-muted"><span>Forme os pares</span>{a.rounds.length > 1 && <span>{s.r + 1}/{a.rounds.length}</span>}</div>
      <p className="mt-2 text-lg font-bold">{withoutMarks(r.say)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">{side('left')}{side('right')}</div>
      {s.wrong && <Note tone="b" title="Ainda não">{`${r.left[s.wrong[0]].text} e ${r.right[s.wrong[1]].text} não formam par.`}</Note>}
      {done && <Note tone="g" title="Todos os pares!">{r.fb}</Note>}
      {done && !last && <Button className="mt-4" onClick={() => setS(nextPairs(a, s))}>Próximo</Button>}
    </div>
  );
}

function Words({ a, onEnd }: P<WordsActivity>) {
  const [i, setI] = useState(0);
  const [sel, setSel] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const r = a.rounds[i];
  const right = checked && wordsRight(r, sel);
  function check() { setChecked(true); if (i === a.rounds.length - 1 && wordsRight(r, sel)) onEnd(true); }
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm text-muted"><span>{a.pause ? 'Toque na palavra depois da qual vem a pausa.' : 'Marque todas as que achar e toque em Conferir.'}</span>{a.rounds.length > 1 && <b>{i + 1}/{a.rounds.length}</b>}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        {r.words.map((w, k) => {
          const on = sel.includes(k);
          return <button key={k} disabled={right} aria-pressed={on} onClick={() => { setChecked(false); setSel(on ? sel.filter((x) => x !== k) : [...sel, k]); }}
            className={cx('rounded-xl border px-3 py-2 text-lg font-bold', on ? (right ? 'border-green bg-green/15' : 'border-amber bg-amber/15') : 'border-line bg-bg-2', on && !a.pause && 'line-through')}>{w}{on && a.pause && <span className="text-amber"> ⏸</span>}</button>;
        })}
      </div>
      {checked && <Note tone={right ? 'g' : 'b'} title={right ? undefined : 'Ainda não'}>{right ? r.fb : (r.tip ?? 'Releia a frase em voz alta: o que pode sair ou mudar?')}</Note>}
      {!right && <Button className="mt-4" disabled={!sel.length} onClick={check}>Conferir</Button>}
      {right && i < a.rounds.length - 1 && <Button className="mt-4" onClick={() => { setI(i + 1); setSel([]); setChecked(false); }}>{a.nextLabel}</Button>}
    </div>
  );
}

function Flip({ a, onEnd }: P<FlipActivity>) {
  const [open, setOpen] = useState<number[]>([]);
  function flip(k: number) { if (open.includes(k)) { if (a.cards[k].say) speak(a.cards[k].say!); return; } const n = [...open, k]; setOpen(n); const voice = a.cards[k].say; if (voice) speak(voice); if (n.length === a.cards.length) onEnd(true); }
  return (
    <div>
      <p className="text-sm text-muted">{a.say ? withoutMarks(a.say) : 'Toque em cada cartão para ver o outro lado.'} {open.length}/{a.cards.length}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {a.cards.map((c, k) => {
          const on = open.includes(k);
          return (
            <button key={k} onClick={() => flip(k)} aria-expanded={on} className={cx(option, 'min-h-24 text-left', on ? 'border-green/50 bg-green/10' : 'border-line bg-bg-2 hover:border-amber/50')}>
              {a.labels && <span className="block text-xs uppercase text-muted">{a.labels[0]}</span>}
              <span className={c.token ? 'text-4xl font-extrabold' : cx(on && 'text-sm text-muted')}>{c.front}</span>
              {on && <span className="mt-2 block border-t border-line pt-2">{a.labels && <span className="block text-xs uppercase text-green">{a.labels[1]}</span>}{c.token && <TokenView t={c.token} size={72} />}{c.back}{c.note && <span className="block text-sm text-muted">{c.note}</span>}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tocar em cada frase para ouvir em inglês; tocar de novo repete. Sem voz no navegador, a leitura continua valendo. */
function Listen({ a, onEnd }: P<ListenActivity>) {
  const [heard, setHeard] = useState<number[]>([]);
  useEffect(() => stopSpeaking, []);
  const grid = a.layout === 'grid';
  const done = heard.length === a.items.length;
  function tap(k: number) {
    const sound = listenSound(a.items[k]);
    speakIn(sound.lang, sound.text);
    if (heard.includes(k)) return;
    const n = [...heard, k];
    setHeard(n);
    if (n.length === a.items.length) onEnd(true);
  }
  return (
    <div>
      <p className="text-sm text-muted" role="status">{done ? a.end : a.say} {heard.length}/{a.items.length}</p>
      <div className={cx('mt-3 grid gap-3', grid && 'grid-cols-2 sm:grid-cols-4')}>
        {a.items.map((it, k) => {
          const on = heard.includes(k);
          return (
            <button key={k} onClick={() => tap(k)} className={cx(option, grid ? 'min-h-24 flex-col justify-center text-center' : 'text-left', 'flex items-center gap-3', on ? 'border-green/50 bg-green/10' : 'border-line bg-bg-2 hover:border-amber/50')}>
              {!grid && <span aria-hidden>🔊</span>}
              <span className="min-w-0">
                <span lang="en" className={cx('block font-bold', grid ? 'text-xl' : 'text-lg')}>{it.text}</span>
                <span className="block text-sm text-muted">{grid && !on ? 'toque' : it.meaning}</span>
              </span>
            </button>
          );
        })}
      </div>
      {heard.length > 0 && !canSpeak() && <p className="mt-3 text-sm text-muted">Este navegador não tem voz em inglês. Leia as frases e toque em cada uma para continuar.</p>}
    </div>
  );
}

/** Investigar todas as pistas e depois responder. */
function Clues({ a, onEnd }: P<CluesActivity>) {
  const [ready, setReady] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <Flip a={a.clues} onEnd={() => setReady(true)} />
      {ready && <Choices a={a.question} onEnd={onEnd} />}
    </div>
  );
}

function Steps({ a, onEnd }: P<StepsActivity>) {
  const [n, setN] = useState(1);
  return (
    <div>
      <ol className="flex flex-col gap-2">{a.list.slice(0, n).map((t, k) => <li key={k} className="rounded-2xl bg-white/5 px-4 py-3 font-bold"><span className="mr-2 text-amber">{k + 1}.</span>{t}</li>)}</ol>
      {n < a.list.length && <Button variant="ghost" className="mt-4" onClick={() => { setN(n + 1); if (n + 1 === a.list.length) onEnd(true); }}>E depois?</Button>}
    </div>
  );
}

const PHASES = ['Inspire pelo nariz', 'Segure o ar', 'Solte pela boca'];
function Breathe({ a, onEnd }: P<BreatheActivity>) {
  const [t, setT] = useState<number | null>(null); // segundos desde o começo
  const total = a.cycles * 12;
  const done = t !== null && t >= total;
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (t === null) return;
    if (t >= total) { end.current(true); return; }
    const id = setTimeout(() => setT(t + 1), 1000);
    return () => clearTimeout(id);
  }, [t, total]);
  const phase = t === null ? 0 : Math.floor((t % 12) / 4);
  if (done) return <Note tone="g" title="Pronto">{a.fb}</Note>;
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div aria-hidden className="flex h-40 w-40 items-center justify-center rounded-full bg-blue/25 transition-transform duration-[4000ms] ease-linear" style={{ transform: `scale(${t !== null && phase < 2 ? 1 : 0.6})` }}>
        <span className="text-4xl font-extrabold">{t === null ? '4' : 4 - (t % 4)}</span>
      </div>
      {t === null ? <><p className="text-muted">Inspire em 4 segundos, segure 4 e solte em 4. São {a.cycles} voltas.</p><Button onClick={() => setT(0)}>Começar</Button></>
        : <p aria-live="polite" className="text-lg font-extrabold">{PHASES[phase]} <span className="block text-sm text-muted">volta {Math.floor(t / 12) + 1} de {a.cycles}</span></p>}
    </div>
  );
}

function Reflect({ a, onEnd }: P<ReflectActivity>) {
  const [v, setV] = useState<string[]>(() => a.questions.map(() => ''));
  const [done, setDone] = useState(false);
  if (done) return <div className="rounded-2xl bg-white/5 p-4"><b>{a.title}</b><dl className="mt-2 flex flex-col gap-2">{a.questions.map((q, k) => <div key={k}><dt className="text-sm text-muted">{q.label}</dt><dd className="whitespace-pre-wrap font-bold">{v[k]}</dd></div>)}</dl></div>;
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); setDone(true); onEnd(true); }}>
      {a.questions.map((q, k) => (
        <label key={k} className="text-sm"><b className="block text-base">{q.label}</b><span className="text-muted">{q.ask}</span>
          <textarea rows={2} maxLength={500} value={v[k]} placeholder={q.example} onChange={(e) => setV(v.map((x, j) => (j === k ? e.target.value : x)))} className="mt-1 w-full rounded-2xl border border-line bg-bg-2 px-4 py-3 text-base outline-none focus:border-amber" />
        </label>
      ))}
      <p className="text-xs text-dim">Só você vê. O texto não é enviado nem fica guardado: se quiser manter, copie antes de sair.</p>
      <Button type="submit" className="self-start" disabled={v.some((x) => !x.trim())}>Juntar</Button>
    </form>
  );
}

function Kanban({ a, onEnd }: P<KanbanActivity>) {
  const [s, setS] = useState(() => startKanban(a));
  const done = kanbanFinished(s);
  function move(k: number) { const n = moveCard(a, s, k); setS(n); if (kanbanFinished(n)) onEnd(true); }
  return (
    <div>
      <p className="text-sm text-muted">Toque na tarefa para ela andar. No máximo {a.wip} em andamento.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {['A fazer', 'Em andamento', 'Feito'].map((name, c) => (
          <div key={name} className="min-h-24 rounded-2xl bg-white/5 p-3">
            <div className="mb-2 text-xs font-extrabold uppercase text-muted">{name}</div>
            <div className="flex flex-col gap-2">{a.cards.map((x, k) => s.col[k] === c && <button key={k} disabled={c === 2} onClick={() => move(k)} className={cx('rounded-xl border px-3 py-2 text-left text-sm font-bold', c === 2 ? 'border-green/40 bg-green/10' : 'border-line bg-bg-2 hover:border-amber/50')}>{x.text}<span className="block text-xs text-muted">{x.due}</span></button>)}</div>
          </div>
        ))}
      </div>
      {s.note && !done && <Note tone="info">{s.note}</Note>}
      {done && <Note tone="g" title="Tudo feito!">{a.fb}</Note>}
      <Progress value={(s.col.filter((c) => c === 2).length / a.cards.length) * 100} className="mt-4" />
    </div>
  );
}
