import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import {
  addCommand, addPart, addPiece, addToDay, allCounted, burnLamp, checkDay, checkPassword, checkPixels, circuitBoard, circuitText, clearSlot, colors, DIRS, dropIn, dropPiece, flipSwitch, mazeCells, moveSim, nextCount, nextMaze, nextPassword, nextPixel, nextSpot, paint, PARTS, PASSWORD_MAX, passwordStrength,
  pickCount, pickFile, radius, runMaze, screensIn, setParallel, simResult, speakable, startCircuit, startCount, startDay, startDesk, startMaze, startMemory, startPassword, startPixel, startSim, startSpot, storedIn, tapSpot, tapThing, turnCard, undoCommand, walkMaze, withoutMarks, wrongPixel,
  type Cell, type CircuitActivity, type CountActivity, type DayActivity, type DeskActivity, type Dir, type GameNote, type GameState, type MazeActivity, type MazeRun, type MemoryActivity, type PasswordActivity, type PixelActivity, type SchoolGame, type SimActivity, type SpotActivity,
} from '@folks/shared';
import { Button, Text } from './ui';
import { Note, RoundHeader, useVoice, type P, type Voice } from './activity-ui';
import { BoardView, TokenView } from './board';
import { NarrationButton } from './sound/narration-button';

type G<T> = P<T> & Voice;
/** Jogos da Escola, iguais à web. As regras vêm prontas do pacote compartilhado (school-games.ts). */
export function SchoolGamePlayer({ a, ...p }: G<SchoolGame>) {
  switch (a.kind) {
    case 'spot': return <Spot a={a} {...p} />;
    case 'maze': return <Maze a={a} {...p} />;
    case 'memory': return <Memory a={a} {...p} />;
    case 'count': return <Count a={a} {...p} />;
    case 'desk': return <Desk a={a} {...p} />;
    case 'day': return <Day a={a} {...p} />;
    case 'password': return <Password a={a} {...p} />;
    case 'pixel': return <Pixel a={a} {...p} />;
    case 'circuit': return <Circuit a={a} {...p} />;
    case 'sim': return <Sim a={a} {...p} />;
  }
}

/** Guarda o estado, avisa uma vez só quando o jogo chega ao fim e fala: o retorno do toque ou `word`. */
function useGame<S extends GameState>(start: () => S, onEnd: (ok: boolean) => void, speak: (t: string) => void): [S, (n: S, word?: string) => void] {
  const [s, setS] = useState(start);
  return [s, (n, word) => {
    setS(n);
    const say = n.note && n.note !== s.note ? (n.note.say ?? n.note.text) : word;
    if (say && n !== s) speak(say);
    if (n.done && !s.done) onEnd(true);
  }];
}
const Feedback = ({ note, title }: { note: GameNote | null; title?: string }) => (note ? <Note tone={note.ok ? 'g' : 'b'} title={note.ok ? (title ?? 'Isso!') : 'Ainda não'}>{note.text}</Note> : null);
const Ask = ({ children, narrator, say }: { children: string; say?: string } & Voice) => (
  <>
    {!!narrator && <NarrationButton narrator={narrator} text={speakable(say ?? children)} />}
    <Text weight="bold" size={17} style={{ lineHeight: 24 }}>{withoutMarks(children)}</Text>
  </>
);
const Next = ({ show, onPress }: { show: boolean; onPress: () => void }) => (show ? <Button title="Próximo" onPress={onPress} /> : null);
const Small = ({ children, live }: { children: ReactNode; live?: boolean }) => <Text tone="muted" weight="bold" size={13} accessibilityLiveRegion={live ? 'polite' : undefined} style={{ textAlign: 'center' }}>{children}</Text>;
const row: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' };

function Box({ label, onPress, color, dashed, disabled, faded, selected, style, children }: { label: string; onPress: () => void; color?: string; dashed?: boolean; disabled?: boolean; faded?: boolean; selected?: boolean; style?: ViewStyle; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: radius.md, borderWidth: 2, borderStyle: dashed ? 'dashed' : 'solid', borderColor: color ?? colors.cardBorder, backgroundColor: color ? `${color}26` : colors.bgElevated, padding: 6, opacity: faded ? 0.4 : pressed ? 0.8 : 1, ...style })}>
      {children}
    </Pressable>
  );
}

function Spot({ a, onEnd, narrator }: G<SpotActivity>) {
  const [i, setI] = useState(0);
  const speak = useVoice(narrator, String(i), a.rounds[i].say);
  const [s, set] = useGame(startSpot, onEnd, speak);
  const r = a.rounds[s.r];
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Toque no desenho" i={s.r} n={a.rounds.length} />
      <Ask narrator={narrator} say={r.say}>{r.ask}</Ask>
      {!!r.word && <View style={{ alignSelf: 'center', borderRadius: 16, backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 8 }}><Text weight="black" size={24} style={{ color: '#1d2433' }}>{r.word}</Text></View>}
      <View style={{ alignSelf: 'center', width: '100%', maxWidth: a.w > a.h ? 440 : 280, aspectRatio: a.w / a.h, borderRadius: 18, overflow: 'hidden' }}>
        <SvgXml xml={a.svg} width="100%" height="100%" />
        {a.spots.map((p, k) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={p.name} disabled={s.hit} onPress={() => set(tapSpot(a, s, k))}
            style={{ position: 'absolute', left: `${((p.x - p.r) / a.w) * 100}%`, top: `${((p.y - p.r) / a.h) * 100}%`, width: `${((p.r * 2) / a.w) * 100}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }}>
            {s.found.includes(p.id) && <Text size={22} style={{ color: '#ffe14d', textShadowColor: '#7a4b00', textShadowRadius: 4 }}>★</Text>}
          </Pressable>
        ))}
      </View>
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onPress={() => { set(nextSpot(s)); setI(s.r + 1); }} />
    </View>
  );
}

const PAD: Dir[] = ['L', 'U', 'D', 'R'];
function Maze({ a, onEnd, narrator }: G<MazeActivity>) {
  const [i, setI] = useState(0);
  const speak = useVoice(narrator, String(i), a.rounds[i].say);
  const [s, set] = useGame(() => startMaze(a), onEnd, speak);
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
  const cells = mazeCells(r, pos, run ? run.path.slice(0, run.i + 1) : []);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title={a.program ? 'Programe o robô' : 'Ache o caminho'} i={s.r} n={a.rounds.length} />
      <Ask narrator={narrator}>{r.say}</Ask>
      <View accessible accessibilityRole="image" accessibilityLabel={`Tabuleiro: ${cells.filter((c) => c.token).map((c) => c.label).join('; ')}`} style={{ alignSelf: 'center', width: '100%', maxWidth: r.w * 62, gap: 4 }}>
        {Array.from({ length: r.h }, (_, y) => (
          <View key={y} style={{ flexDirection: 'row', gap: 4 }}>
            {cells.slice(y * r.w, (y + 1) * r.w).map((c, x) => (
              <View key={x} style={{ flex: 1, aspectRatio: 1, borderRadius: 8, padding: 4, backgroundColor: c.goal ? `${colors.amber}40` : c.trail ? `${colors.green}40` : `${colors.blue}1f` }}>{!!c.token?.svg && <SvgXml xml={c.token.svg} width="100%" height="100%" />}</View>
            ))}
          </View>
        ))}
      </View>
      {a.program && (
        <View accessibilityLiveRegion="polite" style={{ ...row, gap: 6, minHeight: 46, alignItems: 'center', alignContent: 'center', borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 7 }}>
          {s.cmds.length ? s.cmds.map((c, k) => <View key={k} accessible accessibilityLabel={DIRS[c].name} style={{ width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: run?.i === k + 1 ? colors.amber : 'rgba(255,255,255,0.1)' }}><Text weight="black" style={run?.i === k + 1 ? { color: '#3b2300' } : undefined}>{DIRS[c].arrow}</Text></View>) : <Small>Toque nas setas para dar os comandos</Small>}
        </View>
      )}
      <View style={row}>
        {PAD.map((d) => { const off = busy || (a.program && s.cmds.length >= r.max); return <Box key={d} label={DIRS[d].name} disabled={off} faded={off} onPress={() => set(a.program ? addCommand(a, s, d) : walkMaze(a, s, d), DIRS[d].name)} style={{ width: 62, height: 56 }}><Text weight="black" size={24}>{DIRS[d].arrow}</Text></Box>; })}
      </View>
      {a.program && !s.hit && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button variant="ghost" title="Apagar" disabled={busy || !s.cmds.length} onPress={() => set(undoCommand(a, s))} /></View>
          <View style={{ flex: 1 }}><Button title="Rodar" disabled={busy || !s.cmds.length} onPress={() => setRun({ ...runMaze(a, s), i: 0 })} /></View>
        </View>
      )}
      {!run && <Feedback note={s.note} />}
      <Next show={s.hit && !s.done} onPress={() => { set(nextMaze(a, s)); setI(s.r + 1); }} />
    </View>
  );
}

function Memory({ a, onEnd, narrator }: G<MemoryActivity>) {
  const speak = useVoice(narrator, '0', a.say);
  const [s, set] = useGame(startMemory, onEnd, speak);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Jogo da memória" i={0} n={1} />
      <Ask narrator={narrator} say={a.say}>Ache a letra e a figura que começa com ela.</Ask>
      <View style={{ ...row, alignSelf: 'center', maxWidth: 400, width: '100%' }}>
        {a.cards.map((c, k) => {
          const got = s.found.includes(c.p);
          const up = got || s.open.includes(k);
          return <Box key={k} label={up ? c.t.text : `Carta ${k + 1}, virada`} disabled={got} color={got ? colors.green : up ? colors.amber : undefined} onPress={() => set(turnCard(a, s, k), c.say)} style={{ width: '22%', aspectRatio: 1, padding: 2 }}>{up ? <TokenView t={c.t} size={54} textSize={28} /> : <Text tone="muted" weight="black" size={24}>?</Text>}</Box>;
        })}
      </View>
      <Small>{s.found.length} de {a.pairs} pares</Small>
      <Feedback note={s.note} />
    </View>
  );
}

function Count({ a, onEnd, narrator }: G<CountActivity>) {
  const [i, setI] = useState(0);
  const speak = useVoice(narrator, String(i), a.rounds[i].say);
  const [s, set] = useGame(startCount, onEnd, speak);
  const r = a.rounds[s.r];
  const all = allCounted(a, s);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Toque e conte" i={s.r} n={a.rounds.length} />
      <Ask narrator={narrator} say={r.say}>{all ? 'Quantos são?' : 'Toque em cada figura para contar.'}</Ask>
      <View style={row}>
        {Array.from({ length: r.n }, (_, k) => {
          const at = s.tapped.indexOf(k) + 1;
          return (
            <Box key={k} label={at ? `${r.token.text}, número ${at}` : `${r.token.text} para contar`} disabled={at > 0} color={at ? colors.green : undefined} onPress={() => { const n = tapThing(s, k); set(n, allCounted(a, n) ? `${n.tapped.length}. Quantos são?` : String(n.tapped.length)); }}>
              <TokenView t={r.token} size={54} />
              {at > 0 && <View style={{ position: 'absolute', right: -5, top: -5, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.amber }}><Text weight="black" size={13} style={{ color: '#3b2300' }}>{at}</Text></View>}
            </Box>
          );
        })}
      </View>
      {all ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {r.options.map((v) => <Box key={v} label={String(v)} disabled={s.hit || s.wrong.includes(v)} faded={s.hit && v !== r.n} color={s.hit && v === r.n ? colors.green : s.wrong.includes(v) ? colors.red : undefined} onPress={() => set(pickCount(a, s, v))} style={{ flex: 1, minHeight: 60 }}><Text weight="black" size={24}>{v}</Text></Box>)}
        </View>
      ) : <Small>{s.tapped.length} de {r.n}</Small>}
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onPress={() => { set(nextCount(s)); setI(s.r + 1); }} />
    </View>
  );
}

function Desk({ a, onEnd, narrator }: G<DeskActivity>) {
  const speak = useVoice(narrator, '0', a.say);
  const [s, set] = useGame(startDesk, onEnd, speak);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title={a.title} i={0} n={1} />
      <Ask narrator={narrator}>{a.say}</Ask>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {a.folders.map((f, k) => (
          <Box key={k} label={f.name} disabled={s.done} dashed={s.sel !== null && s.wrong !== k} color={s.wrong === k ? colors.red : s.sel !== null ? colors.amber : undefined} onPress={() => set(dropIn(a, s, k))} style={{ flex: 1 }}>
            <TokenView t={f.token} size={54} />
            <Text weight="black" size={11} numberOfLines={1} adjustsFontSizeToFit>{f.name}</Text>
            <Text tone="muted" size={11}>{storedIn(a, s, k)}</Text>
          </Box>
        ))}
      </View>
      {!s.done && (
        <View style={{ ...row, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 10 }}>
          {a.files.map((f, k) => !s.placed.includes(k) && <Box key={k} label={f.name} selected={s.sel === k} color={s.sel === k ? colors.amber : undefined} onPress={() => set(pickFile(s, k), `${f.name}. Agora toque no lugar certo.`)} style={{ width: '30%' }}><TokenView t={f.token} size={44} /><Text weight="bold" size={12} style={{ textAlign: 'center' }}>{f.name}</Text></Box>)}
        </View>
      )}
      <Feedback note={s.note} title={s.done ? a.end.title : undefined} />
    </View>
  );
}

function Day({ a, onEnd, narrator }: G<DayActivity>) {
  const speak = useVoice(narrator, '0', a.say);
  const [s, set] = useGame(() => startDay(a), onEnd, speak);
  const full = !s.day.includes(null);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Monte o seu dia" i={0} n={1} />
      <Ask narrator={narrator}>{a.say}</Ask>
      <Small>Telas: {screensIn(a, s)} de no máximo {a.max}</Small>
      <View style={row}>
        {s.day.map((c, k) => (
          <Box key={k} label={`${a.slots[k]}: ${c === null ? 'vazio' : `${a.chips[c].token.text}, tocar para tirar`}`} disabled={c === null || s.done} dashed={c === null} color={s.over.includes(k) ? colors.red : s.done ? colors.green : undefined} onPress={() => set(clearSlot(s, k))} style={{ width: '31%', minHeight: 88 }}>
            <Text tone="muted" weight="black" size={11}>{a.slots[k]}</Text>
            {c === null ? <Text tone="dim" size={12}>vazio</Text> : <TokenView t={a.chips[c].token} size={46} />}
          </Box>
        ))}
      </View>
      {!s.done && (
        <>
          <View style={row}>{a.chips.map((c, k) => <Box key={k} label={c.token.text} disabled={full} faded={full} onPress={() => set(addToDay(s, k), c.token.text)} style={{ width: '22%' }}><TokenView t={c.token} size={44} /></Box>)}</View>
          <Button title="Ver meu dia" disabled={!full} onPress={() => set(checkDay(a, s))} />
        </>
      )}
      <Feedback note={s.note} title={s.done ? a.end.title : undefined} />
    </View>
  );
}

const LEVEL = [colors.cardBorder, colors.red, colors.amber, colors.green, colors.green];
function Password({ a, onEnd, narrator }: G<PasswordActivity>) {
  const [i, setI] = useState(0);
  const speak = useVoice(narrator, String(i), a.rounds[i].say);
  const [s, set] = useGame(startPassword, onEnd, speak);
  const r = a.rounds[s.r];
  const p = passwordStrength(a, s);
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Senha forte" i={s.r} n={a.rounds.length} />
      <Ask narrator={narrator}>{r.say}</Ask>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, minHeight: 54, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.bgElevated, padding: 9 }}>
        {s.picked.length ? s.picked.map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Tirar ${r.chips[k].text}`} disabled={s.hit} onPress={() => set(dropPiece(s, k))} style={{ borderRadius: 8, backgroundColor: `${colors.amber}33`, paddingHorizontal: 9, paddingVertical: 5 }}><Text weight="black" size={17}>{r.chips[k].text}</Text></Pressable>) : <Text tone="muted" size={14}>Toque nos pedaços</Text>}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>{[1, 2, 3, 4].map((n) => <View key={n} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: n <= p.level ? LEVEL[p.level] : 'rgba(255,255,255,0.1)' }} />)}</View>
      <Small live>{p.label}</Small>
      {!s.hit && (
        <>
          <View style={row}>{r.chips.map((c, k) => !s.picked.includes(k) && <Box key={k} label={c.say} disabled={s.picked.length >= PASSWORD_MAX} faded={s.picked.length >= PASSWORD_MAX} onPress={() => set(addPiece(s, k), c.say)} style={{ paddingHorizontal: 14, minHeight: 48 }}><Text weight="black" size={16}>{c.text}</Text></Box>)}</View>
          <Small>Toque num pedaço da senha para tirar. No máximo {PASSWORD_MAX}.</Small>
          <Button title="Pronto" disabled={!s.picked.length} onPress={() => set(checkPassword(a, s))} />
        </>
      )}
      <Feedback note={s.note} />
      <Next show={s.hit && !s.done} onPress={() => { set(nextPassword(s)); setI(s.r + 1); }} />
    </View>
  );
}

function Pixel({ a, onEnd, narrator }: G<PixelActivity>) {
  const [i, setI] = useState(0);
  const speak = useVoice(narrator, String(i), a.rounds[i].say);
  const [s, set] = useGame(startPixel, onEnd, speak);
  const r = a.rounds[s.r];
  const w = r.code[0].length;
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Imagem em código" i={s.r} n={a.rounds.length} />
      <Ask narrator={narrator}>{r.say}</Ask>
      <Small>1 = pinte · 0 = deixe branco</Small>
      <View style={{ alignSelf: 'center', width: '100%', maxWidth: 380, gap: 4 }}>
        {r.code.map((line, y) => (
          <View key={y} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text weight="black" size={17} style={{ width: 88, letterSpacing: 3, color: s.row === y ? colors.red : colors.blue }}>{line}</Text>
            {[...line].map((_, x) => {
              const k = y * w + x;
              const on = s.on.includes(k);
              return <Pressable key={x} accessibilityRole="button" accessibilityLabel={`linha ${y + 1}, quadrado ${x + 1}`} accessibilityState={{ selected: on }} disabled={s.hit} onPress={() => set(paint(s, k))} style={{ flex: 1, aspectRatio: 1, borderRadius: 6, backgroundColor: on ? '#1f55c9' : '#f1f5f9', borderWidth: 3, borderColor: wrongPixel(r, s, k) ? colors.red : 'transparent' }} />;
            })}
          </View>
        ))}
      </View>
      {!s.hit && <Button title="Conferir" onPress={() => set(checkPixels(a, s))} />}
      <Feedback note={s.note} title={s.hit ? `${r.name}!` : undefined} />
      <Next show={s.hit && !s.done} onPress={() => { set(nextPixel(s)); setI(s.r + 1); }} />
    </View>
  );
}

const Chip = ({ text, on, onPress, grow }: { text: string; on?: boolean; onPress: () => void; grow?: boolean }) => <Box label={text} selected={on} color={on ? colors.amber : undefined} onPress={onPress} style={{ paddingHorizontal: 14, minHeight: 48, ...(grow ? { flex: 1 } : {}) }}><Text weight="bold">{text}</Text></Box>;
function Circuit({ a, onEnd, narrator }: G<CircuitActivity>) {
  const speak = useVoice(narrator, '0', a.say);
  const [s, put] = useGame(startCircuit, onEnd, speak);
  const set = (n: typeof s) => put(n, circuitText(a, n));
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title={a.two ? 'Compare as ligações' : 'Monte o circuito'} i={0} n={1} />
      {a.two && <View style={{ flexDirection: 'row', gap: 8 }}><Chip grow text="Em série" on={!s.parallel} onPress={() => set(setParallel(s, false))} /><Chip grow text="Em paralelo" on={s.parallel} onPress={() => set(setParallel(s, true))} /></View>}
      <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 10 }}><BoardView b={circuitBoard(a, s)} /></View>
      <View style={row}>
        {a.two ? <Chip text={s.burnt ? 'Trocar a lâmpada 1' : 'Queimar a lâmpada 1'} onPress={() => set(burnLamp(s))} />
          : s.parts.length < PARTS.length ? PARTS.map((p) => !s.parts.includes(p.id) && <Chip key={p.id} text={`+ ${p.name}`} onPress={() => set(addPart(s, p.id))} />)
            : <Chip text={s.closed ? 'Abrir o interruptor' : 'Fechar o interruptor'} onPress={() => set(flipSwitch(s))} />}
      </View>
      <Note tone={!a.two && s.done && s.closed ? 'g' : 'info'}>{circuitText(a, s)}</Note>
      {a.two && <Small>Com a lâmpada 1 queimada: em série {s.tested.includes('s') ? '✓ testado' : 'falta testar'} · em paralelo {s.tested.includes('p') ? '✓ testado' : 'falta testar'}</Small>}
    </View>
  );
}

function Sim({ a, onEnd, narrator }: G<SimActivity>) {
  const speak = useVoice(narrator, '0', a.say);
  const [s, set] = useGame(() => startSim(a), onEnd, speak);
  const r = simResult(a, s);
  const step = (label: string, sign: string, off: boolean, go: () => void) => <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={go} style={{ width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', opacity: off ? 0.3 : 1 }}><Text weight="black" size={24}>{sign}</Text></Pressable>;
  return (
    <View style={{ gap: 12 }}>
      <RoundHeader title="Simulador" i={0} n={1} />
      <Ask narrator={narrator}>{a.say}</Ask>
      <View style={{ borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', padding: 14, gap: 6 }}>
        <Text tone="muted" size={13}>{r.title}</Text>
        <Text weight="black" size={28} accessibilityLiveRegion="polite" style={{ color: { g: colors.green, m: colors.amber, b: colors.red }[r.tone] }}>{r.big}</Text>
        <Text size={14} style={{ lineHeight: 20 }}>{r.text}</Text>
        {r.bars.map((b, k) => (
          <View key={k} style={{ gap: 4, marginTop: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text size={13}>{b.label}</Text><Text size={13} weight="black">{b.value}</Text></View>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.1)' }}><View style={{ height: 10, borderRadius: 5, width: `${Math.max(1, b.pct)}%`, backgroundColor: k ? colors.blue : colors.amber }} /></View>
          </View>
        ))}
      </View>
      {a.controls.map((c, k) => (
        <View key={c.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.bgElevated, padding: 8 }}>
          {step(`Diminuir: ${c.label}`, '−', s.at[k] === 0, () => set(moveSim(a, s, k, -1)))}
          <View style={{ flex: 1, alignItems: 'center' }}><Text tone="muted" size={12}>{c.label}</Text><Text weight="black" size={17} accessibilityLiveRegion="polite">{c.stops[s.at[k]].text}</Text></View>
          {step(`Aumentar: ${c.label}`, '+', s.at[k] === c.stops.length - 1, () => set(moveSim(a, s, k, 1)))}
        </View>
      ))}
      <Text tone="dim" size={12}>{a.note}</Text>
      <Small>{Math.min(s.moves, a.moves)} de {a.moves} ajustes</Small>
    </View>
  );
}
