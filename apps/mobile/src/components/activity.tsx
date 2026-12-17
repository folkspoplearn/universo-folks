import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import {
  answerDialog, builtText, choiceSettled, colors, dialogEnd, kanbanFinished, metersOf, moodOf, moveCard, nextChoice, orderFinished, pickChoice, placePiece, radius,
  startChoices, startDialog, startKanban, startOrder, wordsRight, type checkActivityOf,
  type Activity, type BreatheActivity, type ChoicesActivity, type DialogActivity, type FlipActivity, type KanbanActivity, type OrderActivity, type ReflectActivity, type StepsActivity, type Tone, type WordsActivity,
} from '@folks/shared';
import { Button, Progress, Text, s as ui } from './ui';
import { Bubble } from './scene';
import { SheetPlayer } from './sheet-activity';

/** onEnd avisa cada vez que a atividade chega ao fim: true = concluída; false = terminou sem atingir a meta (dá para tentar de novo). */
type P<T> = { a: T; onEnd: (ok: boolean) => void };

/** Atividade da tela ou simulador da prática, igual à web. A regra vem pronta do pacote compartilhado (activity.ts). */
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
    case 'kanban': return <Kanban a={activity} onEnd={onEnd} />;
    case 'sheet': return <SheetPlayer task={activity.task} onEnd={onEnd} />;
  }
}

/** "Confere rapidinho": pergunta solta da tela ou do vídeo, corrigida na hora e sem nota. */
export function QuickCheck({ check, onEnd }: { check: NonNullable<ReturnType<typeof checkActivityOf>>; onEnd: (ok: boolean) => void }) {
  return (
    <View style={{ gap: 12 }}>
      <View>
        <Text tone="amber" weight="black" size={11} style={{ letterSpacing: 0.6 }}>CONFERE RAPIDINHO</Text>
        {!!check.prompt && <Text weight="black" size={18} style={{ marginTop: 4 }}>{check.prompt}</Text>}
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
export function Note({ tone, title, children }: { tone: Tone | 'info'; title?: string; children?: string }) {
  const c = tone === 'info' ? colors.muted : TONE[tone];
  if (!title && !children) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ borderRadius: radius.md, borderWidth: 1, borderColor: `${c}66`, backgroundColor: `${c}1a`, paddingHorizontal: 14, paddingVertical: 11 }}>
      {!!title && <Text weight="black" size={14} style={{ color: c }}>{title}</Text>}
      {!!children && <Text size={14} style={{ lineHeight: 20 }}>{children}</Text>}
    </View>
  );
}
const Again = ({ onPress }: { onPress: () => void }) => <Button variant="ghost" title="Tentar de novo" onPress={onPress} />;

function Option({ text, onPress, color, disabled, faded, center, selected }: { text: string; onPress: () => void; color?: string; disabled?: boolean; faded?: boolean; center?: boolean; selected?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, borderColor: color ?? colors.cardBorder, backgroundColor: color ? `${color}26` : colors.bgElevated, opacity: faded ? 0.4 : pressed ? 0.8 : 1 })}>
      <Text weight="bold" style={center ? { textAlign: 'center' } : undefined}>{text}</Text>
    </Pressable>
  );
}

function Choices({ a, onEnd }: P<ChoicesActivity>) {
  const [s, setS] = useState(startChoices);
  const step = a.steps[s.i];
  const settled = choiceSettled(a, s);
  const meters = metersOf(a, s);
  const built = builtText(a, s);
  const last = s.i === a.steps.length - 1;
  const chosen = s.picked === null ? null : step.options[s.picked];
  // sem fechamento para mostrar: termina junto com a resposta certa
  const closes = last && a.mode === 'right' && !a.win?.text && !a.win?.title;
  function go(n: typeof s) { setS(n); if (n.end) onEnd(n.end === 'won'); }
  function pick(k: number) { const p = pickChoice(a, s, k); setS(p); if (closes && !settled && choiceSettled(a, p)) onEnd(true); }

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
      {!!step.text && <Text weight="bold" size={17} style={{ lineHeight: 24 }}>{step.text}</Text>}
      {step.before !== undefined && <Text tone="muted" size={13}>{step.before < 0 ? `Gastou ${-step.before}% da bateria.` : `Recarregou ${step.before}%.`} O que você faz agora?</Text>}
      <View style={step.inline ? { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } : { gap: 8 }}>
        {step.options.map((o, k) => {
          const wrong = s.tried.includes(k);
          const on = s.picked === k;
          const good = on && (a.mode === 'right' ? o.ok : (o.delta ?? 0) > 0 || o.ok);
          return (
            <View key={`${s.i}-${k}`} style={step.inline ? { flexGrow: 1, flexBasis: '45%' } : undefined}>
              <Option text={o.text} center={step.inline} selected={on} disabled={wrong || settled} faded={settled && !on} color={good ? colors.green : wrong || (on && settled) ? colors.red : undefined} onPress={() => pick(k)} />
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

function Flip({ a, onEnd }: P<FlipActivity>) {
  const [open, setOpen] = useState<number[]>([]);
  function flip(k: number) { if (open.includes(k)) return; const n = [...open, k]; setOpen(n); if (n.length === a.cards.length) onEnd(true); }
  return (
    <View style={{ gap: 10 }}>
      <Text tone="muted" size={14}>Toque em cada cartão para ver o outro lado. {open.length}/{a.cards.length}</Text>
      {a.cards.map((c, k) => {
        const on = open.includes(k);
        return (
          <Pressable key={k} accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => flip(k)} style={{ borderRadius: radius.md, borderWidth: 1, borderColor: on ? `${colors.green}80` : colors.cardBorder, backgroundColor: on ? `${colors.green}1a` : colors.bgElevated, padding: 14, gap: 3 }}>
            {a.labels && <Text tone="muted" weight="bold" size={11} style={{ textTransform: 'uppercase' }}>{a.labels[0]}</Text>}
            <Text weight="bold" tone={on ? 'muted' : 'ink'} size={on ? 14 : 16}>{c.front}</Text>
            {on && <View style={{ marginTop: 8, borderTopWidth: 1, borderColor: colors.cardBorder, paddingTop: 8, gap: 3 }}>{a.labels && <Text tone="green" weight="bold" size={11} style={{ textTransform: 'uppercase' }}>{a.labels[1]}</Text>}<Text weight="bold" size={16}>{c.back}</Text>{!!c.note && <Text tone="muted" size={13}>{c.note}</Text>}</View>}
          </Pressable>
        );
      })}
    </View>
  );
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
