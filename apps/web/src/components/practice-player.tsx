'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { simulatorActivityOf, errorMessage, isAnswered, questionSpeech, soundOf, type AnswerPayload, type AstroLook, type Narration, type PublicQuestion, type SceneResult, type SoundSpec } from '@folks/shared';
import { useSession } from '@/lib/session';
import { useAutoSpeak, useNarrator } from '@/lib/narrator';
import { playSound, stopSound } from '@/lib/sound';
import { QuestionVisual } from './question-visual';
import { QuestionScene, SceneOutcome } from './scene';
import { ActivityPlayer } from './activity';
import { SkipLink } from './slides-player';
import { Astro, Guide, Raw, cx, ic } from './proto/ui';
import { Kpis, NarrBtn, PHead, WinHero } from './proto/lesson-ui';

type Draft = Partial<AnswerPayload>;
/** O que a API devolve por questão depois da correção (ver gradeQuestion). */
type Item = {
  questionId: string;
  correct: boolean;
  selfReported?: boolean;
  explanation?: string | null;
  correctOptionIds?: string[];
  feedback?: Array<{ optionId: string; feedback: string }>;
  answer?: number | string[];
  pairs?: Array<{ left: string; right: string }>;
  wrong?: Array<{ text: string; group: number; feedback?: string | null }>;
  scene?: SceneResult;
};
type Result = { correct: number; total: number; scorePct: number; xpEarned: number; items: Item[]; passed?: boolean; passingPct?: number; next?: string | null };

const LINES = ['Pensa com calma.', 'Bora!', 'Você consegue!', 'Quase lá!'];

/**
 * Prática do banco (lesson() do protótipo): uma questão por vez; a correção é feita no servidor ao final (ADR 0011).
 * O cronômetro vale o bônus de XP da API: 10 XP por acerto e +5 se responder em até 10 s.
 */
export function PracticePlayer({ lessonId, questions, onFinished, onExit, look, narration, eyebrow = 'Prática' }: {
  lessonId: string; questions: PublicQuestion[]; onFinished: (nextLessonId?: string | null) => void; onExit: () => void; look?: AstroLook | null; narration?: Narration | null; eyebrow?: string;
}) {
  const { api } = useSession();
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences(), staleTime: 5 * 60_000 });
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home(), staleTime: 60_000 });
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [review, setReview] = useState(false);
  const started = useRef(0);
  useEffect(() => { started.current = Date.now(); }, [i]);
  useEffect(() => { window.scrollTo(0, 0); }, [i, result]);
  useEffect(() => () => stopSound(), []);

  const q = questions[i];
  const a = answers[q?.id];
  const set = (d: Draft) => setAnswers((st) => ({ ...st, [q.id]: { ...st[q.id], ...d } }));

  // narração: a pergunta (say ou enunciado) ao abrir; no fim, o resultado da rodada
  const narrator = useNarrator(narration);
  const resultText = result ? `Você acertou ${result.correct} de ${result.total}. ${result.passed !== false ? 'Mandou bem!' : 'Bora revisar e tentar de novo?'}` : '';
  const speech = result ? resultText : q ? questionSpeech(q) : '';
  useAutoSpeak(narrator, result ? 'resultado' : (q?.id ?? ''), speech);

  async function next() {
    narrator.stop();
    // tempo de resposta (bônus de XP quando o cronômetro está ligado)
    const timed = { ...answers, [q.id]: { ...answers[q.id], timeMs: Date.now() - started.current } };
    setAnswers(timed);
    if (i < questions.length - 1) return setI(i + 1);
    setBusy(true);
    setErr(null);
    try {
      const r = await api.learning.submitPractice(lessonId, questions.map((x) => ({ questionId: x.id, ...timed[x.id] }) as AnswerPayload));
      setResult({ ...((r.result ?? r) as Result), passed: r.passed as boolean | undefined, next: (r.completion as { next?: { lessonId?: string | null } } | null)?.next?.lessonId ?? null });
    } catch (e) { setErr(errorMessage(e)); }
    finally { setBusy(false); }
  }

  if (result) {
    const pass = result.passed !== false;
    const byId = new Map(result.items.map((it) => [it.questionId, it]));
    return (
      <>
        <div className="center">
          {pass ? <WinHero title="Lição concluída!" xp={result.xpEarned} look={look} /> : (
            <>
              <Astro mood="wave" look={look} />
              <h1 className="big" style={{ color: 'var(--gold)' }}>Ainda não</h1>
            </>
          )}
          <p className="sub">{pass ? 'Próxima etapa da trilha liberada.' : `Precisava acertar ${Math.ceil(((result.passingPct ?? 70) / 100) * result.total)} de ${result.total}. Revise e tente de novo.`}</p>
        </div>
        <Kpis xp={result.xpEarned} accuracy={Math.round(result.scorePct)} streak={home.data?.progress.streakDays} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button className={cx('btn', pass && result.next && 'green')} onClick={() => onFinished(pass ? result.next : null)}>{pass && result.next ? 'Continuar' : 'Voltar à trilha'}</button>
          <button className="btn glass" onClick={() => setReview(!review)}>{review ? 'Esconder as respostas' : 'Ver as respostas'}</button>
        </div>
        {review && questions.map((x, k) => {
          const it = byId.get(x.id);
          return (
            <div key={x.id} className="card" style={{ padding: 16, borderColor: it?.correct ? 'rgba(69,212,131,.5)' : 'rgba(255,92,108,.5)' }}>
              {x.scene && <p style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic', marginBottom: 4 }}>“{x.scene.says}”</p>}
              <b style={{ fontSize: 14 }}>{k + 1}. {x.prompt}</b>
              <QuestionVisual visual={x.visual} />
              <div style={{ marginTop: 4, fontSize: 13, fontWeight: 800, color: it?.correct ? 'var(--green)' : 'var(--red)' }}>{it?.correct ? 'Certa' : 'Errada'}</div>
              {!it?.correct && it?.scene?.kind !== 'SERVICE' && <CorrectAnswer q={x} item={it} />}
              {!!it?.explanation && it.scene?.kind !== 'SERVICE' && <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}>{it.explanation}</p>}
              <SceneOutcome scene={x.scene} result={it?.scene} />
            </div>
          );
        })}
      </>
    );
  }

  const timer = prefs.data?.questionTimer !== false;
  return (
    <>
      <PHead onExit={() => { narrator.stop(); onExit(); }} progress={(i / questions.length) * 100} right={<NarrBtn narrator={narrator} text={speech} />} />
      <span className="eyebrow">{eyebrow}</span>
      <h1 className="qtitle">{q.prompt}</h1>
      <QuestionScene scene={q.scene} />
      {!(q.type === 'SIMULATOR' && simulatorActivityOf(q)?.hideVisual) && <QuestionVisual visual={q.visual} />}
      {!q.scene && <Guide look={look}>{i === 0 ? 'Você consegue!' : LINES[i % LINES.length]}</Guide>}
      <SoundButton key={`s${q.id}`} spec={soundOf(q.audio)} />
      {timer && <Timer key={`t${q.id}`} />}
      <QuestionInput key={q.id} q={q} a={a} set={set} />
      {err && <p role="alert" style={{ color: 'var(--red)', fontWeight: 700 }}>{err}</p>}
      <button className="btn" onClick={next} disabled={!isAnswered(q, a) || busy}>{busy ? 'Corrigindo…' : i < questions.length - 1 ? 'Continuar' : 'Ver resultado'}</button>
    </>
  );
}

/** .timer: a barra que esvazia. Respondendo em até 10 s, a questão certa vale o bônus de rapidez (10 XP + 5); depois, só os 10 XP. */
function Timer() {
  const FAST = 10_000;
  const [fast, setFast] = useState(true);
  useEffect(() => { const t = setTimeout(() => setFast(false), FAST); return () => clearTimeout(t); }, []);
  return (
    <div className="timer" aria-label={fast ? 'Responda rápido para ganhar o bônus de XP' : 'Sem bônus de rapidez nesta questão'}>
      <div className="tt"><i className="tb" style={{ animationDuration: `${2 * FAST}ms` }} /><span className="mid" /></div>
      <span className={cx('tv', fast ? 'g' : 'o')}>{fast ? '+15 XP' : '+10 XP'}</span>
    </div>
  );
}

/** Som da questão: voz do navegador (TTS), notas sintetizadas (mesmo motor do app) ou arquivo de áudio. */
export function SoundButton({ spec }: { spec: SoundSpec | null }) {
  const [on, setOn] = useState(false);
  useEffect(() => () => stopSound(), []);
  if (!spec) return null;
  return (
    <button className={cx('listen', on && 'playing')} onClick={() => { setOn(true); playSound(spec, () => setOn(false)); }}>
      <Raw html={ic('speaker')} style={{ display: 'contents' }} />Ouvir
    </button>
  );
}

export function QuestionInput({ q, a, set }: { q: PublicQuestion; a: Draft | undefined; set: (d: Draft) => void }) {
  switch (q.type) {
    case 'SINGLE_CHOICE':
    case 'TRUE_FALSE':
    case 'MULTIPLE_CHOICE': {
      const multi = q.type === 'MULTIPLE_CHOICE';
      const sel = new Set(a?.optionIds ?? []);
      return (
        <div className={cx('opts', q.type === 'TRUE_FALSE' && 'row tf')}>
          {q.options.map((o) => (
            <button key={o.id} className={cx('opt', sel.has(o.id) && 'sel')} aria-pressed={sel.has(o.id)}
              onClick={() => set({ optionIds: multi ? (sel.has(o.id) ? [...sel].filter((x) => x !== o.id) : [...sel, o.id]) : [o.id] })}>
              {o.text}
            </button>
          ))}
        </div>
      );
    }
    case 'NUMBER':
      return (
        <input className="inp" type="number" inputMode="decimal" aria-label="Sua resposta" placeholder="Sua resposta" value={a?.value ?? ''} style={{ fontSize: 24, fontWeight: 800 }}
          onChange={(e) => set({ value: e.target.value === '' ? undefined : Number(e.target.value) })} />
      );
    case 'ORDER':
    case 'BUILD_SENTENCE': {
      const seq = a?.sequence ?? [];
      // peças podem repetir: controla pelo índice
      const used = usedIndexes(q.pieces, seq);
      const col = q.type === 'ORDER';
      return (
        <div>
          <div className={cx('bkline', col && 'bkv')}>
            {seq.length === 0 && <span className="bkph">{col ? 'Toque nos passos na ordem certa' : 'Toque nas palavras para montar a frase'}</span>}
            {seq.map((p, k) => <button key={k} className="bkw" title="Tirar" onClick={() => set({ sequence: seq.filter((_, j) => j !== k) })}>{p}</button>)}
          </div>
          <div className={cx('bkpool', col && 'bkv')}>
            {q.pieces.map((p, k) => (used.has(k) ? <span key={k} className="bkw ghost">{p}</span> : <button key={k} className="bkw" onClick={() => set({ sequence: [...seq, p] })}>{p}</button>))}
          </div>
        </div>
      );
    }
    case 'MATCH_PAIRS':
      return <MatchPairs q={q} a={a} set={set} />;
    case 'CLASSIFY': {
      const asg = new Map((a?.assignments ?? []).map((x) => [x.item, x.group]));
      return (
        <div className="list">
          {q.items.map((it) => (
            <div key={it} className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <b>{it}</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {q.groups.map((g, gi) => (
                  <button key={g} className={cx('chip', asg.get(it) === gi && 'on')} aria-pressed={asg.get(it) === gi}
                    onClick={() => { asg.set(it, gi); set({ assignments: [...asg].map(([item, group]) => ({ item, group })) }); }}>{g}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case 'SIMULATOR': {
      const activity = simulatorActivityOf(q)?.activity;
      if (activity) {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <ActivityPlayer key={q.id} activity={activity} onEnd={(ok) => set({ simulator: { correct: ok } })} />
            {a?.simulator === undefined && <SkipLink onClick={() => set({ simulator: { correct: false } })}>Não consegui, seguir sem concluir</SkipLink>}
          </div>
        );
      }
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="sub" style={{ fontSize: 13 }}>O simulador “{q.simulator.id}” roda no app. Fez o desafio lá? Informe o resultado.</p>
          <div className="opts row">
            <button className={cx('opt', a?.simulator?.correct === true && 'sel')} onClick={() => set({ simulator: { correct: true } })}>Atingi a meta</button>
            <button className={cx('opt', a?.simulator?.correct === false && 'sel')} onClick={() => set({ simulator: { correct: false } })}>Não consegui</button>
          </div>
        </div>
      );
    }
  }
}

function usedIndexes(pieces: string[], seq: string[]) {
  const used = new Set<number>();
  for (const p of seq) {
    const k = pieces.findIndex((x, j) => x === p && !used.has(j));
    if (k >= 0) used.add(k);
  }
  return used;
}

function MatchPairs({ q, a, set }: { q: Extract<PublicQuestion, { type: 'MATCH_PAIRS' }>; a: Draft | undefined; set: (d: Draft) => void }) {
  const [left, setLeft] = useState<string | null>(null);
  const pairs = a?.pairs ?? [];
  const pairOf = new Map(pairs.map((p) => [p.left, p.right]));
  const usedCount = (r: string) => pairs.filter((p) => p.right === r).length;
  const available = (r: string, idx: number) => q.right.slice(0, idx + 1).filter((x) => x === r).length > usedCount(r);
  return (
    <>
      <div className="mtgrid">
        <div>{q.left.map((l) => <button key={l} className={cx('mtb', left === l && 'on', pairOf.has(l) && 'done')} onClick={() => setLeft(l)}>{pairOf.has(l) ? `${l} → ${pairOf.get(l)}` : l}</button>)}</div>
        <div>
          {q.right.map((r, idx) => (
            <button key={`${r}-${idx}`} className="mtb" disabled={!left || !available(r, idx)} style={!left || !available(r, idx) ? { opacity: 0.4 } : undefined}
              onClick={() => { if (!left) return; set({ pairs: [...pairs.filter((p) => p.left !== left), { left, right: r }] }); setLeft(null); }}>{r}</button>
          ))}
        </div>
      </div>
      {pairs.length > 0 && <button className="skip" style={{ marginTop: 8, color: 'var(--dim)', fontWeight: 700, fontSize: 13, textDecoration: 'underline' }} onClick={() => set({ pairs: [] })}>Recomeçar</button>}
    </>
  );
}

function CorrectAnswer({ q, item }: { q: PublicQuestion; item?: Item }) {
  if (!item) return null;
  const line = (children: React.ReactNode) => <p style={{ marginTop: 4, fontSize: 13 }}>{children}</p>;
  if ('options' in q && Array.isArray(item.correctOptionIds)) {
    const ids = item.correctOptionIds;
    const t = q.options.filter((o) => ids.includes(o.id)).map((o) => o.text).join(', ');
    return line(<>Resposta: <b>{t}</b>{item.feedback?.[0]?.feedback ? <span style={{ display: 'block', color: 'var(--muted)' }}>{item.feedback[0].feedback}</span> : null}</>);
  }
  if (item.answer !== undefined) return line(<>Resposta: <b>{Array.isArray(item.answer) ? item.answer.join(q.type === 'ORDER' ? ' → ' : ' ') : String(item.answer)}</b></>);
  if (Array.isArray(item.pairs)) return line(<>Pares: <b>{item.pairs.map((p) => `${p.left} = ${p.right}`).join(' · ')}</b></>);
  if (Array.isArray(item.wrong) && q.type === 'CLASSIFY') return <ul style={{ marginTop: 4, fontSize: 13 }}>{item.wrong.map((w) => <li key={w.text}><b>{w.text}</b> → {q.groups[w.group]}{w.feedback ? <span style={{ color: 'var(--muted)' }}> · {w.feedback}</span> : null}</li>)}</ul>;
  return null;
}
