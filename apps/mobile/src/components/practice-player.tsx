import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pressable, TextInput, View } from 'react-native';
import { simulatorActivityOf, colors, errorMessage, isAnswered, micChallengeOf, questionSpeech, radius, soundOf, type AnswerPayload, type Narration, type PublicQuestion, type SceneResult , AstroLook } from '@folks/shared';
import { useAutoSpeak, useNarrator } from '@/lib/narrator';
import { useSession } from '@/lib/session';
import { Text, s as ui, useScrollTop } from './ui';
import { Btn, Eyebrow, GlassCard, P } from './proto';
import { Kpis, NarrBtn, PHead, WinHero } from './lesson-ui';
import { Guide } from './space/guide';
import { QuestionVisual } from './question-visual';
import { QuestionScene, SceneOutcome } from './scene';
import { ActivityPlayer, SkipLink } from './activity';
import { Astronaut } from './space/astronaut';
import { QuestionSound } from './sound/question-sound';
import { MicChallengeView } from './sound/mic-challenge';

type Draft = Partial<AnswerPayload>;
/** O que a API devolve por questão depois da correção (ver gradeQuestion). */
type Item = {
  questionId: string; correct: boolean; selfReported?: boolean; explanation?: string | null;
  correctOptionIds?: string[]; feedback?: { optionId: string; feedback: string }[];
  answer?: number | string[]; pairs?: { left: string; right: string }[];
  wrong?: { text: string; group: number; feedback?: string | null }[];
  scene?: SceneResult;
};
type Result = { correct: number; total: number; scorePct: number; xpEarned: number; items: Item[]; passed?: boolean; passingPct?: number; next?: string | null };

/** Prática do banco (lesson() do protótipo): uma questão por vez; a correção é feita no servidor ao final (ADR 0011). */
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

  useScrollTop(result ? 'resultado' : i);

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
      <View style={{ gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          {pass ? <WinHero title="Lição concluída!" xp={result.xpEarned} look={look} /> : (
            <>
              <Astronaut mood="wave" look={look} width={190} />
              <Text weight="black" size={32} style={{ color: P.gold }}>Ainda não</Text>
            </>
          )}
          <Text style={{ color: P.muted, textAlign: 'center' }}>{pass ? 'Próxima etapa da trilha liberada.' : `Precisava acertar ${Math.ceil(((result.passingPct ?? 70) / 100) * result.total)} de ${result.total}. Revise e tente de novo.`}</Text>
        </View>
        <Kpis xp={result.xpEarned} accuracy={result.scorePct} streak={home.data?.progress.streakDays} />
        <View style={{ gap: 12 }}>
          <Btn title={pass && result.next ? 'Continuar' : 'Voltar à trilha'} onPress={() => onFinished(pass ? result.next : null)} />
          <Btn kind="glass" title={review ? 'Esconder as respostas' : 'Ver as respostas'} onPress={() => setReview(!review)} />
        </View>
        {review && questions.map((x, k) => {
          const it = byId.get(x.id);
          return (
            <GlassCard key={x.id} style={{ padding: 16, borderColor: it?.correct ? 'rgba(69,212,131,0.5)' : 'rgba(255,92,108,0.5)' }}>
              {x.scene && <Text size={13} style={{ color: P.muted, fontStyle: 'italic', marginBottom: 4 }}>“{x.scene.says}”</Text>}
              <Text weight="bold" size={14}>{k + 1}. {x.prompt}</Text>
              <QuestionVisual visual={x.visual} />
              <Text weight="bold" size={13} style={{ marginTop: 4, color: it?.correct ? colors.green : colors.red }}>{it?.correct ? 'Certa' : 'Errada'}</Text>
              {!it?.correct && it?.scene?.kind !== 'SERVICE' && <CorrectAnswer q={x} item={it} />}
              {!!it?.explanation && it.scene?.kind !== 'SERVICE' && <Text size={13} style={{ color: P.muted, marginTop: 6 }}>{it.explanation}</Text>}
              <SceneOutcome scene={x.scene} result={it?.scene} />
            </GlassCard>
          );
        })}
      </View>
    );
  }

  const timer = prefs.data?.questionTimer !== false;
  return (
    <View style={{ gap: 20 }}>
      <PHead onExit={() => { narrator.stop(); onExit(); }} progress={(i / questions.length) * 100} right={<NarrBtn narrator={narrator} text={speech} />} />
      <View style={{ gap: 8 }}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <Text weight="black" size={23} style={{ lineHeight: 29 }} accessibilityRole="header">{q.prompt}</Text>
      </View>
      <QuestionScene scene={q.scene} />
      {!(q.type === 'SIMULATOR' && simulatorActivityOf(q)?.hideVisual) && <QuestionVisual visual={q.visual} />}
      {!q.scene && <Guide look={look} text={i === 0 ? 'Você consegue!' : LINES[i % LINES.length]} />}
      <QuestionSound key={`s${q.id}`} spec={soundOf(q.audio)} />
      {timer && <Timer key={`t${q.id}`} />}
      <View><QuestionInput key={q.id} q={q} a={a} set={set} /></View>
      {err && <Text weight="bold" style={{ color: P.red }}>{err}</Text>}
      <Btn title={i < questions.length - 1 ? 'Continuar' : 'Ver resultado'} onPress={next} loading={busy} disabled={!isAnswered(q, a)} />
    </View>
  );
}
const LINES = ['Pensa com calma.', 'Bora!', 'Você consegue!', 'Quase lá!'];

/**
 * .timer: a barra que esvazia. Respondendo em até 10 s, a questão certa vale o bônus de rapidez
 * (regra da API: 10 XP + 5); depois, só os 10 XP.
 */
function Timer() {
  const FAST = 10_000;
  const [el, setEl] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const iv = setInterval(() => { const e = Date.now() - t0; setEl(e); if (e >= 2 * FAST) clearInterval(iv); }, 100);
    return () => clearInterval(iv);
  }, []);
  const fast = el < FAST;
  const left = Math.max(0, 1 - el / (2 * FAST));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={fast ? 'Responda rápido para ganhar o bônus de XP' : 'Sem bônus de rapidez nesta questão'}>
      <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
        <View style={{ width: `${left * 100}%`, height: '100%', borderRadius: 5, backgroundColor: fast ? P.green : '#ff9a3d' }} />
        <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, backgroundColor: 'rgba(255,255,255,0.4)' }} />
      </View>
      <View style={{ minWidth: 78, alignItems: 'center', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999, backgroundColor: fast ? 'rgba(69,212,131,0.18)' : 'rgba(255,154,61,0.2)' }}>
        <Text weight="black" size={13} style={{ color: fast ? '#7ff0b0' : '#ffb871' }}>{fast ? '+15 XP' : '+10 XP'}</Text>
      </View>
    </View>
  );
}

function Chip({ label, on, onPress, disabled, prefix }: { label: string; on?: boolean; onPress: () => void; disabled?: boolean; prefix?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={({ pressed }) => ({ borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 15, borderColor: on ? P.amber : P.line2, backgroundColor: on ? 'rgba(255,176,32,0.15)' : P.glass, boxShadow: `0 ${pressed ? 1 : 3}px 0 rgba(0,0,0,0.35)`, transform: [{ translateY: pressed ? 2 : 0 }], opacity: disabled ? 0.35 : 1 })}>
      <Text weight="bold" size={16} style={{ color: P.ink }}>{prefix && <Text tone="amber" weight="black">{prefix} </Text>}{label}</Text>
    </Pressable>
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
        <View style={{ gap: 8, flexDirection: q.type === 'TRUE_FALSE' ? 'row' : 'column' }}>
          {q.options.map((o) => (
            <View key={o.id} style={q.type === 'TRUE_FALSE' ? { flex: 1 } : undefined}>
              <Chip label={o.text} on={sel.has(o.id)} onPress={() => set({ optionIds: multi ? (sel.has(o.id) ? [...sel].filter((x) => x !== o.id) : [...sel, o.id]) : [o.id] })} />
            </View>
          ))}
        </View>
      );
    }
    case 'NUMBER':
      return (
        <TextInput keyboardType="decimal-pad" accessibilityLabel="Sua resposta" value={a?.value === undefined ? '' : String(a.value)} placeholderTextColor={colors.dim} placeholder="Sua resposta"
          onChangeText={(t) => { const n = Number(t.replace(',', '.')); set({ value: t.trim() === '' || Number.isNaN(n) ? undefined : n }); }}
          style={[ui.input, { fontSize: 24 }]} />
      );
    case 'ORDER':
    case 'BUILD_SENTENCE': {
      const seq = a?.sequence ?? [];
      const used = usedIndexes(q.pieces, seq);
      const col = q.type === 'ORDER';
      return (
        <View>
          <View style={{ minHeight: 56, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.cardBorder, padding: 10, gap: 8, flexDirection: col ? 'column' : 'row', flexWrap: 'wrap' }}>
            {seq.length === 0 && <Text tone="dim" size={13}>{col ? 'Toque nos passos na ordem certa' : 'Toque nas palavras para montar a frase'}</Text>}
            {seq.map((p, k) => <Chip key={k} label={p} on prefix={col ? `${k + 1}.` : undefined} onPress={() => set({ sequence: seq.filter((_, j) => j !== k) })} />)}
          </View>
          <View style={{ marginTop: 10, gap: 8, flexDirection: col ? 'column' : 'row', flexWrap: 'wrap' }}>
            {q.pieces.map((p, k) => <Chip key={k} label={p} disabled={used.has(k)} onPress={() => set({ sequence: [...seq, p] })} />)}
          </View>
        </View>
      );
    }
    case 'MATCH_PAIRS':
      return <MatchPairs q={q} a={a} set={set} />;
    case 'CLASSIFY': {
      const asg = new Map((a?.assignments ?? []).map((x) => [x.item, x.group]));
      return (
        <View style={{ gap: 10 }}>
          {q.items.map((it) => (
            <View key={it} style={{ borderRadius: radius.md, backgroundColor: colors.bgElevated, padding: 12, gap: 8 }}>
              <Text weight="bold">{it}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {q.groups.map((g, gi) => <Chip key={g} label={g} on={asg.get(it) === gi} onPress={() => { asg.set(it, gi); set({ assignments: [...asg].map(([item, group]) => ({ item, group })) }); }} />)}
              </View>
            </View>
          ))}
        </View>
      );
    }
    case 'SIMULATOR': {
      const mic = micChallengeOf(q.simulator);
      if (mic) return <MicAnswer challenge={mic} answer={a?.simulator} set={set} />;
      const activity = simulatorActivityOf(q)?.activity;
      if (activity) {
        return (
          <View style={{ gap: 14 }}>
            <ActivityPlayer activity={activity} onEnd={(ok) => set({ simulator: { correct: ok } })} />
            {a?.simulator === undefined && <SkipLink title="Não consegui, seguir sem concluir" onPress={() => set({ simulator: { correct: false } })} />}
          </View>
        );
      }
      return (
        <View style={{ gap: 10 }}>
          <Text tone="muted" size={13}>O simulador “{q.simulator.id}” ainda não está disponível aqui. Fez o desafio? Informe o resultado.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Chip label="Atingi a meta" on={a?.simulator?.correct === true} onPress={() => set({ simulator: { correct: true } })} /></View>
            <View style={{ flex: 1 }}><Chip label="Não consegui" on={a?.simulator?.correct === false} onPress={() => set({ simulator: { correct: false } })} /></View>
          </View>
        </View>
      );
    }
  }
}

/** Questão de microfone (simulator mic_pitch): o app ouve e informa se a pessoa acertou a nota. */
function MicAnswer({ challenge, answer, set }: { challenge: NonNullable<ReturnType<typeof micChallengeOf>>; answer: Draft['simulator']; set: (d: Draft) => void }) {
  const [round, setRound] = useState(0);
  if (answer) {
    return (
      <View style={{ gap: 10, alignItems: 'center' }}>
        <Text weight="black" size={18} style={{ color: answer.correct ? colors.green : colors.red }}>{answer.correct ? 'Afinado! Conseguiu ✓' : 'Não foi dessa vez'}</Text>
        <Btn kind="glass" title="Tentar de novo" onPress={() => { set({ simulator: undefined }); setRound(round + 1); }} />
      </View>
    );
  }
  return <MicChallengeView key={round} challenge={challenge} onResult={(correct, values) => set({ simulator: { correct, values } })} />;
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
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1, gap: 8 }}>
        {q.left.map((l) => <Chip key={l} label={pairOf.has(l) ? `${l} → ${pairOf.get(l)}` : l} on={left === l || pairOf.has(l)} onPress={() => setLeft(l)} />)}
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        {q.right.map((r, idx) => (
          <Chip key={`${r}-${idx}`} label={r} disabled={!left || !available(r, idx)}
            onPress={() => { if (!left) return; set({ pairs: [...pairs.filter((p) => p.left !== left), { left, right: r }] }); setLeft(null); }} />
        ))}
        {pairs.length > 0 && <Pressable onPress={() => set({ pairs: [] })}><Text tone="dim" weight="bold" size={12} style={{ textDecorationLine: 'underline' }}>Recomeçar</Text></Pressable>}
      </View>
    </View>
  );
}

function CorrectAnswer({ q, item }: { q: PublicQuestion; item?: Item }) {
  if (!item) return null;
  if ('options' in q && Array.isArray(item.correctOptionIds)) {
    const ids = item.correctOptionIds;
    return <Text size={13} style={{ marginTop: 4 }}>Resposta: <Text weight="black" size={13}>{q.options.filter((o) => ids.includes(o.id)).map((o) => o.text).join(', ')}</Text>{item.feedback?.[0]?.feedback ? `\n${item.feedback[0].feedback}` : ''}</Text>;
  }
  if (item.answer !== undefined) return <Text size={13} style={{ marginTop: 4 }}>Resposta: <Text weight="black" size={13}>{Array.isArray(item.answer) ? item.answer.join(q.type === 'ORDER' ? ' → ' : ' ') : String(item.answer)}</Text></Text>;
  if (Array.isArray(item.pairs)) return <Text size={13} style={{ marginTop: 4 }}>Pares: <Text weight="black" size={13}>{item.pairs.map((p) => `${p.left} = ${p.right}`).join(' · ')}</Text></Text>;
  if (Array.isArray(item.wrong) && q.type === 'CLASSIFY') return <Text size={13} style={{ marginTop: 4 }}>{item.wrong.map((w) => `${w.text} → ${q.groups[w.group]}${w.feedback ? ` · ${w.feedback}` : ''}`).join('\n')}</Text>;
  return null;
}
