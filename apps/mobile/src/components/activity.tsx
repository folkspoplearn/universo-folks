import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import {
  answerDialog, builtText, choiceSettled, choiceSpeech, colors, dialogEnd, kanbanFinished, lineHint, lineRoundDone, metersOf, moodOf, moveCard, nextChoice, nextLine, nextPairs, orderFinished, pairsRoundDone, pickChoice, placePiece, radius, speakable,
  listenSound, startChoices, startDialog, startKanban, startLine, startOrder, startPairs, tapLine, tapPair, withoutMarks, wordsRight, type checkActivityOf,
  type Activity, type BreatheActivity, type Board, type ChoicesActivity, type ChoiceStep, type CluesActivity, type DialogActivity, type FlipActivity, type KanbanActivity, type LineActivity, type ListenActivity, type OrderActivity, type PairsActivity, type ReflectActivity, type StepsActivity, type Token, type Tone, type WordsActivity,
} from '@folks/shared';
import { Button, Progress, Text, s as ui } from './ui';
import { Bubble } from './scene';
import { playSound, stopSound } from '@/lib/sound';
import { SheetPlayer } from './sheet-activity';
import { BoardView, TokenView } from './board';
import { Note, RoundHeader, Tile, useVoice, type P, type Voice } from './activity-ui';
import { SchoolGamePlayer } from './school-games';
import { LiveSim, Scene } from './live-activity';
import { NarrationButton } from './sound/narration-button';

export { Note };

/** Atividade da tela ou simulador da prática, igual à web. A regra vem pronta do pacote compartilhado (activity.ts). */
export function ActivityPlayer({ activity, onEnd, narrator }: { activity: Activity; onEnd: (ok: boolean) => void } & Voice) {
  switch (activity.kind) {
    case 'choices': return <Choices a={activity} onEnd={onEnd} narrator={narrator} />;
    case 'dialog': return <Dialog a={activity} onEnd={onEnd} />;
    case 'order': return <Order a={activity} onEnd={onEnd} />;
    case 'words': return <Words a={activity} onEnd={onEnd} />;
    case 'flip': return <Flip a={activity} onEnd={onEnd} narrator={narrator} />;
    case 'steps': return <Steps a={activity} onEnd={onEnd} />;
    case 'breathe': return <Breathe a={activity} onEnd={onEnd} />;
    case 'reflect': return <Reflect a={activity} onEnd={onEnd} />;
    case 'scene': return <Scene a={activity} onEnd={onEnd} />;
    case 'live-sim': return <LiveSim a={activity} onEnd={onEnd} />;
    case 'kanban': return <Kanban a={activity} onEnd={onEnd} />;
    case 'line': return <Line a={activity} onEnd={onEnd} narrator={narrator} />;
    case 'pairs': return <Pairs a={activity} onEnd={onEnd} narrator={narrator} />;
    case 'sheet': return <SheetPlayer task={activity.task} onEnd={onEnd} />;
    case 'listen': return <Listen a={activity} onEnd={onEnd} />;
    case 'clues': return <Clues a={activity} onEnd={onEnd} />;
    default: return <SchoolGamePlayer a={activity} onEnd={onEnd} narrator={narrator} />;
  }
}

/** "Confere rapidinho": pergunta solta da tela ou do vídeo, corrigida na hora e sem nota. */
/** .vwchk: "Confere rapidinho" (a pergunta de por quê depois da tela). */
export function QuickCheck({ check, onEnd }: { check: NonNullable<ReturnType<typeof checkActivityOf>>; onEnd: (ok: boolean) => void }) {
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.15)', paddingTop: 12 }}>
      <View style={{ gap: 8 }}>
        <Text weight="black" size={12} style={{ color: '#7fd8ff', letterSpacing: 1.2, textTransform: 'uppercase' }}>Confere rapidinho</Text>
        {!!check.prompt && <Text weight="black" size={16} style={{ lineHeight: 19 }}>{check.prompt}</Text>}
      </View>
      <ActivityPlayer activity={check.activity} onEnd={onEnd} />
    </View>
  );
}
/** Link discreto ("Pular atividade"). */
export function SkipLink({ title, onPress }: { title: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 8 }}><Text tone="dim" weight="bold" size={13} style={{ textDecorationLine: 'underline' }}>{title}</Text></Pressable>;
}

const TONE: Record<Tone, string> = { g: colors.green, m: colors.amber, b: colors.red };
const Again = ({ onPress }: { onPress: () => void }) => <Button variant="ghost" title="Tentar de novo" onPress={onPress} />;

function Option({ text, token, board, card, onPress, color, disabled, faded, center, selected }: { text: string; token?: Token; board?: Board; card?: boolean; onPress: () => void; color?: string; disabled?: boolean; faded?: boolean; center?: boolean; selected?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={text} accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 12, borderColor: color === colors.green ? '#45d483' : color === colors.red ? '#ff7a85' : color ?? 'rgba(255,255,255,0.16)', backgroundColor: color === colors.green ? 'rgba(69,212,131,0.18)' : color === colors.red ? 'rgba(255,122,133,0.16)' : color ? `${color}26` : 'rgba(255,255,255,0.05)', opacity: faded ? 0.4 : pressed ? 0.8 : 1, ...(card ? { flex: 1, minHeight: 68, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 } : {}) })}>
      {board ? <BoardView b={board} /> : token ? <TokenView t={token} size={76} /> : <Text weight="bold" size={card ? 18 : 15} style={center || card ? { textAlign: 'center' } : undefined}>{text}</Text>}
    </Pressable>
  );
}

function Choices({ a, onEnd, narrator }: P<ChoicesActivity> & Voice) {
  const [s, setS] = useState(startChoices);
  const step = a.steps[s.i];
  const settled = choiceSettled(a, s);
  const meters = metersOf(a, s);
  const built = builtText(a, s);
  const last = s.i === a.steps.length - 1;
  const chosen = s.picked === null ? null : step.options[s.picked];
  // sem fechamento para mostrar: termina junto com a resposta certa
  const closes = last && a.mode === 'right' && !a.win?.text && !a.win?.title;
  const speak = useVoice(step.say ? narrator : undefined, String(s.i), step.say ?? '');
  function go(n: typeof s) { setS(n); if (n.end) onEnd(n.end === 'won'); }
  function pick(k: number) { const p = pickChoice(a, s, k); setS(p); if (p !== s && step.say) speak(choiceSpeech(step.options[k])); if (closes && !settled && choiceSettled(a, p)) onEnd(true); }

  if (s.end) {
    const won = s.end === 'won';
    return (
      <View style={{ gap: 14 }}>
        <Meters meters={meters} />
        <Note tone={won ? 'g' : 'm'} title={won ? (a.win?.title ?? 'Muito bem!') : 'Ainda não foi dessa vez'}>{won ? a.win?.text : a.lose}</Note>
        {!won && <Again onPress={() => setS(startChoices())} />}
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Meters meters={meters} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <Text tone="muted" weight="black" size={11} style={{ flex: 1, textTransform: 'uppercase' }}>{step.tag || a.title || ''}</Text>
        {a.steps.length > 1 && <Text tone="muted" weight="black" size={11}>{s.i + 1}/{a.steps.length}</Text>}
      </View>
      {step.heard?.map((h, k) => <View key={k} style={{ alignSelf: 'flex-start', borderRadius: 16, borderBottomLeftRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 8 }}><Text weight="bold" size={14}>{h}</Text></View>)}
      {!!step.quote && <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12 }}><Text weight="bold" style={{ fontStyle: 'italic' }}>{step.quote}</Text></View>}
      {!!step.say && !!narrator && <NarrationButton narrator={narrator} text={speakable(step.say)} />}
      {!!step.message && <Phone m={step.message} reply={settled ? chosen?.text : undefined} />}
      {!!step.board && <BoardView b={settled && step.solved ? step.solved : step.board} />}
      {!!step.item && <View style={{ alignSelf: 'center', maxWidth: '100%', alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: settled ? colors.green : colors.cardBorder, backgroundColor: settled ? `${colors.green}1a` : 'rgba(255,255,255,0.05)', paddingHorizontal: 22, paddingVertical: 18 }}><TokenView t={step.item} size={110} textSize={22} /></View>}
      {!!step.text && <Text weight="bold" size={step.item ? 15 : 17} tone={step.item ? 'muted' : undefined} style={{ lineHeight: 24, ...(step.item ? { textAlign: 'center' } : {}) }}>{step.text}</Text>}
      {step.before !== undefined && <Text tone="muted" size={13}>{step.before < 0 ? `Gastou ${-step.before}% da bateria.` : `Recarregou ${step.before}%.`} O que você faz agora?</Text>}
      <View style={step.inline || step.cards ? { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } : { gap: 8 }}>
        {step.options.map((o, k) => {
          const wrong = s.tried.includes(k);
          const on = s.picked === k;
          const good = on && (a.mode === 'right' ? o.ok : (o.delta ?? 0) > 0 || o.ok);
          return (
            <View key={`${s.i}-${k}`} style={step.inline ? (step.flow ? undefined : { flexGrow: 1, flexBasis: '45%' }) : step.cards ? { width: step.options.length === 3 ? '31%' : '48%', flexGrow: step.options.length > 3 ? 0 : 1 } : undefined}>
              <Option text={o.text} token={o.token} board={o.board} card={step.cards} center={step.inline} selected={on} disabled={wrong || settled} faded={settled && !on} color={good ? colors.green : wrong || (on && settled) ? colors.red : undefined} onPress={() => pick(k)} />
            </View>
          );
        })}
      </View>
      {chosen && <Note tone={chosen.ok ? 'g' : 'b'} title={a.mode === 'right' ? (chosen.ok ? 'Isso!' : 'Ainda não. Tente outra.') : chosen.delta !== undefined ? `${chosen.delta > 0 ? '+' : ''}${chosen.delta}` : undefined}>{chosen.why}</Note>}
      {built && <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: `${colors.amber}66`, backgroundColor: `${colors.amber}1a`, padding: 12 }}>{!!built.label && <Text tone="amber" weight="black" size={11}>{built.label}</Text>}<Text weight="bold">{built.text}</Text></View>}
      {settled && !!step.after && <Text tone="muted" size={14}>{step.after}</Text>}
      {settled && !closes && <Button title={last ? 'Ver como ficou' : (a.nextLabel ?? 'Próximo')} onPress={() => go(nextChoice(a, s))} />}
    </View>
  );
}

/** Celular com a mensagem que chegou e, depois de resolver, a resposta. */
function Phone({ m, reply }: { m: NonNullable<ChoiceStep['message']>; reply?: string }) {
  const say = (t: string, mine: boolean, k: number) => <View key={k} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%', borderRadius: 14, borderBottomLeftRadius: mine ? 14 : 4, borderBottomRightRadius: mine ? 4 : 14, backgroundColor: mine ? '#166534' : '#1f2937', paddingHorizontal: 11, paddingVertical: 8 }}><Text size={14} style={{ color: '#fff' }}>{t}</Text></View>;
  return (
    <View style={{ alignSelf: 'center', width: '100%', maxWidth: 310, borderRadius: 26, borderWidth: 4, borderColor: '#374151', backgroundColor: '#111827', padding: 11, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingBottom: 8 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151' }}><TokenView t={m.avatar} size={30} /></View>
        <View style={{ flex: 1 }}><Text weight="black" size={14} style={{ color: '#fff' }}>{m.from}</Text><Text size={11} style={{ color: '#9ca3af' }}>{m.sub}</Text></View>
      </View>
      <View style={{ gap: 7 }}>{m.lines.map((l, k) => say(l, false, k))}{!!reply && say(reply, true, 99)}</View>
    </View>
  );
}

function Meters({ meters }: { meters: ReturnType<typeof metersOf> }) {
  if (!meters.length) return null;
  return (
    <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12, gap: 10 }}>
      {meters.map((m) => (
        <View key={m.label} accessible accessibilityLabel={`${m.label}: ${m.text}`} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><Text weight="bold" size={12}>{m.label}</Text><Text tone="muted" weight="bold" size={12}>{m.text}{meters.length === 1 ? ` · meta ${m.goal}${m.unit}` : ''}</Text></View>
          <Progress value={m.pct} color={m.ok ? colors.green : colors.amber} />
        </View>
      ))}
    </View>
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
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12 }}>
        {!!a.place && <Text tone="amber" weight="black" size={11} style={{ textTransform: 'uppercase' }}>{a.place}</Text>}
        <Text size={14}>{a.context}</Text>
      </View>
      {s.path.map((p, k) => (
        <View key={k} style={{ gap: 6, opacity: k === s.path.length - 1 ? 1 : 0.6 }}>
          <View style={{ alignSelf: 'flex-start', maxWidth: '85%', borderRadius: 16, borderBottomLeftRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 8 }}><Text size={14}>{p.say}</Text></View>
          <View style={{ alignSelf: 'flex-end', maxWidth: '85%', borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: `${colors.amber}33`, paddingHorizontal: 12, paddingVertical: 8 }}><Text weight="bold" size={14}>{p.option.text}</Text></View>
          {k === s.path.length - 1 && !!p.option.why && <Text weight="bold" size={13} style={{ textAlign: 'right', color: TONE[p.option.tone] }}>{p.option.why}</Text>}
        </View>
      ))}
      <View accessibilityLiveRegion="polite"><Bubble who={a.cast} label={a.label} mood={end ? moodOf(MOOD[end]) : prev ? moodOf(MOOD[prev.option.tone]) : undefined}>{node.say}</Bubble></View>
      {end ? (
        <>
          <Note tone={end} title={a.ends[end].title}>{a.ends[end].text}</Note>
          {end !== 'g' && <Again onPress={() => setS(startDialog(a))} />}
        </>
      ) : (
        <View style={{ gap: 8, marginTop: 6 }}>
          <Text tone="muted" weight="black" size={11}>O QUE VOCÊ RESPONDE?</Text>
          {node.options.map((o, k) => <Option key={`${s.node}-${k}`} text={o.text} onPress={() => answer(k)} />)}
        </View>
      )}
    </View>
  );
}

function Order({ a, onEnd }: P<OrderActivity>) {
  const [s, setS] = useState(startOrder);
  const done = orderFinished(a, s);
  const flow = a.sentence ? ({ flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const) : { gap: 8 };
  function tap(k: number) { const n = placePiece(a, s, k); setS(n); if (orderFinished(a, n)) onEnd(true); }
  return (
    <View style={{ gap: 12 }}>
      <Text tone="muted" size={14}>{a.sentence ? 'Toque nas palavras na ordem certa.' : 'Toque nos passos na ordem certa.'}</Text>
      {s.placed.length > 0 && <View style={flow}>{s.placed.map((k, i) => <View key={k} style={{ borderRadius: 12, backgroundColor: `${colors.green}26`, paddingHorizontal: 12, paddingVertical: 9 }}><Text weight="bold">{a.sentence ? '' : `${i + 1}. `}{a.pieces[k]}</Text></View>)}</View>}
      {!done && <View style={flow}>{a.pieces.map((p, k) => (s.placed.includes(k) ? null : <Option key={k} text={p} color={s.wrong === k ? colors.red : undefined} onPress={() => tap(k)} />))}</View>}
      {s.wrong !== null && <Note tone="b" title="Ainda não">{s.placed.length ? 'Pense no que vem logo depois do último.' : 'Esse não é o primeiro.'}</Note>}
      {done && <Note tone="g" title="Na ordem certa!">{a.fb}</Note>}
    </View>
  );
}

/** Tocar na ordem, em rodadas (Escola): palavras, letras ou figuras. */
function Line({ a, onEnd, narrator }: P<LineActivity> & Voice) {
  const [s, setS] = useState(startLine);
  const r = a.rounds[s.r];
  const speak = useVoice(narrator, String(s.r), r.say);
  const done = lineRoundDone(a, s);
  const last = s.r === a.rounds.length - 1;
  const pics = r.answer.some((t) => t.svg);
  const hint = lineHint(a, s);
  function tap(k: number) {
    const n = tapLine(a, s, k);
    if (n.placed === s.placed && n.wrong === s.wrong && s.wrong !== k) return;
    setS(n);
    const end = lineRoundDone(a, n);
    const word = r.pieces[k].text.toLowerCase();
    speak(end ? r.spoken || 'Isso!' : n.wrong === k ? `${word}. ${lineHint(a, n)}` : word);
    if (last && end) onEnd(true);
  }
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Toque na ordem certa" i={s.r} n={a.rounds.length} />
      {!!narrator && !r.dictation && <NarrationButton narrator={narrator} text={speakable(r.say)} />}
      {r.dictation && narrator?.mode && !done ? <Button variant="ghost" title="🔊 Ouvir a palavra" onPress={() => speak(r.dictation!)} /> : !!r.board && <BoardView b={r.board} />}
      <Text weight="bold" size={17} style={{ lineHeight: 24 }}>{withoutMarks(r.text ?? r.say)}</Text>
      <View accessibilityLabel={`Sua ordem: ${s.placed.length} de ${r.answer.length}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {r.answer.map((t, i) => {
          const on = i < s.placed.length;
          return (
            <View key={i} style={{ minWidth: pics ? 72 : 46, minHeight: pics ? 72 : 46, maxWidth: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 2, borderStyle: on ? 'solid' : 'dashed', borderColor: on ? colors.green : colors.cardBorder, backgroundColor: on ? `${colors.green}26` : undefined, paddingHorizontal: 10, paddingVertical: 6 }}>
              {on ? <TokenView t={t} size={56} /> : <Text tone="dim" weight="black">{i + 1}</Text>}
            </View>
          );
        })}
      </View>
      {!done && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {r.pieces.map((t, k) => !s.placed.includes(k) && <Tile key={`${s.r}-${k}`} t={t} onPress={() => tap(k)} color={s.wrong === k ? colors.red : colors.amber} size={56} />)}
        </View>
      )}
      {!!hint && <Note tone="b" title="Ainda não">{hint}</Note>}
      {done && <Note tone="g" title="Na ordem certa!">{r.fb}</Note>}
      {done && !last && <Button title="Próximo" onPress={() => setS(nextLine(a, s))} />}
    </View>
  );
}
/** Formar pares (Escola): um de cada lado, começando por qualquer um. */
function Pairs({ a, onEnd, narrator }: P<PairsActivity> & Voice) {
  const [s, setS] = useState(startPairs);
  const r = a.rounds[s.r];
  const speak = useVoice(narrator, String(s.r), r.say);
  const done = pairsRoundDone(a, s);
  const last = s.r === a.rounds.length - 1;
  const word = (side: 'left' | 'right', k: number) => { const t = r[side][k].text.toLowerCase(); return side === 'left' && r.english ? `[[${t}]]` : t; };
  function tap(side: 'left' | 'right', k: number) {
    const n = tapPair(a, s, side, k);
    setS(n);
    const end = pairsRoundDone(a, n);
    const made = n.done.length > s.done.length ? n.done[n.done.length - 1] : null;
    if (end) speak(r.spoken || 'Todos os pares!');
    else if (made) speak(`${word('left', made[0])} e ${word('right', made[1])}. Isso!`);
    else if (n.wrong) speak(`${word('left', n.wrong[0])} e ${word('right', n.wrong[1])} não formam par. Tente outro.`);
    else if (n[side] === k) speak(word(side, k));
    if (last && !done && end) onEnd(true);
  }
  const side = (name: 'left' | 'right') => (
    <View style={{ flex: 1, gap: 8 }}>
      {r[name].map((t, k) => {
        const x = name === 'left' ? 0 : 1;
        const at = s.done.findIndex((d) => d[x] === k);
        const on = s[name] === k;
        const color = at >= 0 ? colors.green : on ? colors.amber : s.wrong?.[x] === k ? colors.red : undefined;
        return <Tile key={`${s.r}-${k}`} t={t} size={50} fill color={color} disabled={at >= 0} selected={on} badge={at >= 0 ? at + 1 : undefined} onPress={() => tap(name, k)} />;
      })}
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Forme os pares" i={s.r} n={a.rounds.length} />
      {!!narrator && <NarrationButton narrator={narrator} text={speakable(r.say)} />}
      <Text weight="bold" size={17} style={{ lineHeight: 24 }}>{withoutMarks(r.say)}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>{side('left')}{side('right')}</View>
      {s.wrong && <Note tone="b" title="Ainda não">{`${r.left[s.wrong[0]].text} e ${r.right[s.wrong[1]].text} não formam par.`}</Note>}
      {done && <Note tone="g" title="Todos os pares!">{r.fb}</Note>}
      {done && !last && <Button title="Próximo" onPress={() => setS(nextPairs(a, s))} />}
    </View>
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
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}><Text tone="muted" size={14} style={{ flex: 1 }}>{a.pause ? 'Toque na palavra depois da qual vem a pausa.' : 'Marque todas as que achar e toque em Conferir.'}</Text>{a.rounds.length > 1 && <Text tone="muted" weight="bold">{i + 1}/{a.rounds.length}</Text>}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {r.words.map((w, k) => {
          const on = sel.includes(k);
          const c = on ? (right ? colors.green : colors.amber) : undefined;
          return (
            <Pressable key={`${i}-${k}`} accessibilityRole="button" accessibilityState={{ selected: on }} disabled={right} onPress={() => { setChecked(false); setSel(on ? sel.filter((x) => x !== k) : [...sel, k]); }}
              style={{ borderRadius: 12, borderWidth: 1, borderColor: c ?? colors.cardBorder, backgroundColor: c ? `${c}26` : colors.bgElevated, paddingHorizontal: 12, paddingVertical: 9 }}>
              <Text weight="bold" size={17} style={on && !a.pause ? { textDecorationLine: 'line-through' } : undefined}>{w}{on && a.pause ? ' ⏸' : ''}</Text>
            </Pressable>
          );
        })}
      </View>
      {checked && <Note tone={right ? 'g' : 'b'} title={right ? undefined : 'Ainda não'}>{right ? r.fb : (r.tip ?? 'Releia a frase em voz alta: o que pode sair ou mudar?')}</Note>}
      {!right && <Button title="Conferir" disabled={!sel.length} onPress={check} />}
      {right && i < a.rounds.length - 1 && <Button title={a.nextLabel} onPress={() => { setI(i + 1); setSel([]); setChecked(false); }} />}
    </View>
  );
}

function Flip({ a, onEnd, narrator }: P<FlipActivity> & Voice) {
  const [open, setOpen] = useState<number[]>([]);
  const speak = useVoice(narrator, '0', a.say ?? '');
  function flip(k: number) { if (a.cards[k].say) speak(a.cards[k].say!); if (open.includes(k)) return; const n = [...open, k]; setOpen(n); if (n.length === a.cards.length) onEnd(true); }
  return (
    <View style={{ gap: 10 }}>
      <Text tone="muted" size={14}>{a.say ? withoutMarks(a.say) : 'Toque em cada cartão para ver o outro lado.'} {open.length}/{a.cards.length}</Text>
      {a.cards.map((c, k) => {
        const on = open.includes(k);
        return (
          <Pressable key={k} accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => flip(k)} style={{ borderRadius: radius.md, borderWidth: 1, borderColor: on ? `${colors.green}80` : colors.cardBorder, backgroundColor: on ? `${colors.green}1a` : colors.bgElevated, padding: 14, gap: 3 }}>
            {a.labels && <Text tone="muted" weight="bold" size={11} style={{ textTransform: 'uppercase' }}>{a.labels[0]}</Text>}
            <Text weight="bold" tone={on ? 'muted' : 'ink'} size={c.token ? 32 : on ? 14 : 16}>{c.front}</Text>
            {on && <View style={{ marginTop: 8, borderTopWidth: 1, borderColor: colors.cardBorder, paddingTop: 8, gap: 3 }}>{a.labels && <Text tone="green" weight="bold" size={11} style={{ textTransform: 'uppercase' }}>{a.labels[1]}</Text>}{!!c.token && <TokenView t={c.token} size={72} />}<Text weight="bold" size={16}>{c.back}</Text>{!!c.note && <Text tone="muted" size={13}>{c.note}</Text>}</View>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tocar em cada frase para ouvir em inglês; tocar de novo repete. Ouvir é a atividade: não depende da narração do curso. */
function Listen({ a, onEnd }: P<ListenActivity>) {
  const [heard, setHeard] = useState<number[]>([]);
  useEffect(() => stopSound, []);
  const grid = a.layout === 'grid';
  const done = heard.length === a.items.length;
  function tap(k: number) {
    void playSound(listenSound(a.items[k]));
    if (heard.includes(k)) return;
    const n = [...heard, k];
    setHeard(n);
    if (n.length === a.items.length) onEnd(true);
  }
  return (
    <View style={{ gap: 10 }}>
      <Text tone="muted" size={14}>{done ? a.end : a.say} {heard.length}/{a.items.length}</Text>
      <View style={{ gap: 10, ...(grid ? { flexDirection: 'row', flexWrap: 'wrap' } : {}) }}>
        {a.items.map((it, k) => {
          const on = heard.includes(k);
          const meaning = grid && !on ? 'toque' : it.meaning;
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${it.text} (${meaning})`} accessibilityHint="Toque para ouvir em inglês" onPress={() => tap(k)} style={{ borderRadius: radius.md, borderWidth: 1, borderColor: on ? `${colors.green}80` : colors.cardBorder, backgroundColor: on ? `${colors.green}1a` : colors.bgElevated, padding: 14, gap: 12, flexDirection: 'row', alignItems: 'center', ...(grid ? { flexBasis: '45%', flexGrow: 1, minHeight: 88, justifyContent: 'center' } : {}) }}>
              {!grid && <Text size={18}>🔊</Text>}
              <View style={{ flexShrink: 1, gap: 2 }}>
                <Text weight="bold" size={grid ? 20 : 17} style={grid ? { textAlign: 'center' } : undefined}>{it.text}</Text>
                <Text tone="muted" size={13} style={grid ? { textAlign: 'center' } : undefined}>{meaning}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Investigar todas as pistas e depois responder. */
function Clues({ a, onEnd }: P<CluesActivity>) {
  const [ready, setReady] = useState(false);
  return <View style={{ gap: 22 }}><Flip a={a.clues} onEnd={() => setReady(true)} />{ready && <Choices a={a.question} onEnd={onEnd} />}</View>;
}

function Steps({ a, onEnd }: P<StepsActivity>) {
  const [n, setN] = useState(1);
  return (
    <View style={{ gap: 8 }}>
      {a.list.slice(0, n).map((t, k) => <View key={k} style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12 }}><Text weight="bold"><Text tone="amber" weight="black">{k + 1}. </Text>{t}</Text></View>)}
      {n < a.list.length && <Button variant="ghost" title="E depois?" onPress={() => { setN(n + 1); if (n + 1 === a.list.length) onEnd(true); }} />}
    </View>
  );
}

const PHASES = ['Inspire pelo nariz', 'Segure o ar', 'Solte pela boca'];
function Breathe({ a, onEnd }: P<BreatheActivity>) {
  const [t, setT] = useState<number | null>(null); // segundos desde o começo
  const total = a.cycles * 12;
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (t === null) return;
    if (t >= total) { end.current(true); return; }
    const id = setTimeout(() => setT(t + 1), 1000);
    return () => clearTimeout(id);
  }, [t, total]);
  if (t !== null && t >= total) return <Note tone="g" title="Pronto">{a.fb}</Note>;
  const phase = t === null ? 0 : Math.floor((t % 12) / 4);
  const inPhase = t === null ? 0 : (t % 4) + 1;
  const size = t === null ? 100 : phase === 0 ? 90 + inPhase * 18 : phase === 1 ? 162 : 162 - inPhase * 18;
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ height: 170, justifyContent: 'center' }}><View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `${colors.blue}40`, alignItems: 'center', justifyContent: 'center' }}><Text weight="black" size={34}>{t === null ? 4 : 4 - (t % 4)}</Text></View></View>
      {t === null ? <><Text tone="muted" style={{ textAlign: 'center' }}>Inspire em 4 segundos, segure 4 e solte em 4. São {a.cycles} voltas.</Text><Button title="Começar" onPress={() => setT(0)} style={{ alignSelf: 'stretch' }} /></>
        : <View accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}><Text weight="black" size={18}>{PHASES[phase]}</Text><Text tone="muted" size={13}>volta {Math.floor(t / 12) + 1} de {a.cycles}</Text></View>}
    </View>
  );
}

function Reflect({ a, onEnd }: P<ReflectActivity>) {
  const [v, setV] = useState<string[]>(() => a.questions.map(() => ''));
  const [done, setDone] = useState(false);
  if (done) return <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 14, gap: 8 }}><Text weight="black">{a.title}</Text>{a.questions.map((q, k) => <View key={k}><Text tone="muted" size={13}>{q.label}</Text><Text weight="bold">{v[k]}</Text></View>)}</View>;
  return (
    <View style={{ gap: 14 }}>
      {a.questions.map((q, k) => (
        <View key={k} style={{ gap: 4 }}>
          <Text weight="bold">{q.label}</Text><Text tone="muted" size={13}>{q.ask}</Text>
          <TextInput multiline maxLength={500} accessibilityLabel={`${q.label} ${q.ask}`} value={v[k]} placeholder={q.example} placeholderTextColor={colors.dim} onChangeText={(t) => setV(v.map((x, j) => (j === k ? t : x)))} style={[ui.input, { minHeight: 70, textAlignVertical: 'top' }]} />
        </View>
      ))}
      <Text tone="dim" size={12}>Só você vê. O texto não é enviado nem fica guardado: se quiser manter, copie antes de sair.</Text>
      <Button title="Juntar" disabled={v.some((x) => !x.trim())} onPress={() => { setDone(true); onEnd(true); }} />
    </View>
  );
}

function Kanban({ a, onEnd }: P<KanbanActivity>) {
  const [s, setS] = useState(() => startKanban(a));
  const done = kanbanFinished(s);
  function move(k: number) { const n = moveCard(a, s, k); setS(n); if (kanbanFinished(n)) onEnd(true); }
  return (
    <View style={{ gap: 12 }}>
      <Text tone="muted" size={14}>Toque na tarefa para ela andar. No máximo {a.wip} em andamento.</Text>
      {['A fazer', 'Em andamento', 'Feito'].map((name, c) => (
        <View key={name} style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 12, gap: 8 }}>
          <Text tone="muted" weight="black" size={11} style={{ textTransform: 'uppercase' }}>{name}</Text>
          {a.cards.map((x, k) => (s.col[k] === c ? <Option key={k} text={`${x.text} · ${x.due}`} disabled={c === 2} color={c === 2 ? colors.green : undefined} onPress={() => move(k)} /> : null))}
        </View>
      ))}
      {!!s.note && !done && <Note tone="info">{s.note}</Note>}
      {done && <Note tone="g" title="Tudo feito!">{a.fb}</Note>}
    </View>
  );
}
