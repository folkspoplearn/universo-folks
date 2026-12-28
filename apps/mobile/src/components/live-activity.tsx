import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pressable, View, useWindowDimensions } from 'react-native';
import {
  colors, nextScene, pickScene, radius, rewindScene, sceneShown, settleLiveSim, simFrameOf, simPicture, slideLiveSim, startLiveSim, startScene,
  type LiveSimActivity, type SceneActivity, type SimMedia,
} from '@folks/shared';
import { useSession } from '@/lib/session';
import { sfx } from '@/lib/sound';
import { Note, type P } from './activity-ui';
import { LessonPicture } from './lesson-picture';
import { Button, ErrorBox, Loading, Text } from './ui';

const WEEK = 7 * 24 * 3600_000;

/** `CENA`: a pessoa decide e a cena mostra a consequência. Errou: volta no tempo e tenta outra. */
export function Scene({ a, onEnd }: P<SceneActivity>) {
  const { api } = useSession();
  const media = useQuery({ queryKey: ['lesson-media', 'scenes', a.scenes.join()], queryFn: () => api.lessonMedia.scenes(a.scenes), staleTime: WEEK });
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences(), staleTime: 5 * 60_000 });
  const [s, setS] = useState(startScene);
  const { height } = useWindowDimensions();
  if (media.isPending) return <Loading />;
  if (media.isError) return <ErrorBox error={media.error} onRetry={() => void media.refetch()} />;
  const round = a.rounds[s.r];
  const chosen = s.picked === null ? null : round.options[s.picked];
  const picture = media.data[sceneShown(a, s)];
  const last = s.r === a.rounds.length - 1;
  function pick(k: number) {
    const n = pickScene(a, s, k);
    setS(n);
    if (prefs.data?.soundEffects !== false) sfx(round.options[k].ok);
    if (n.done && !s.done) onEnd(true);
  }
  return (
    <View style={{ gap: 10 }}>
      {!!picture && <View style={{ alignSelf: 'center', width: '100%', maxWidth: Math.max(240, height * 0.42 * (320 / 260)), borderRadius: 18, overflow: 'hidden' }}><LessonPicture html={picture} label={chosen ? chosen.why : round.ask} /></View>}
      {chosen ? (
        <>
          <Note tone={chosen.ok ? 'g' : 'b'} title={chosen.ok ? 'Funcionou!' : 'Não deu certo'}>{chosen.why}</Note>
          {!chosen.ok && <Button title="Voltar no tempo e tentar de novo" onPress={() => setS(rewindScene(a, s))} />}
          {chosen.ok && !last && <Button title="Próxima decisão" onPress={() => setS(nextScene(a, s))} />}
        </>
      ) : (
        <>
          {!!round.speech && (
            <View style={{ backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
              {!!a.who && <Text weight="black" size={12} style={{ color: '#7a4bd0', marginBottom: 2 }}>{a.who}</Text>}
              <Text weight="bold" size={15} style={{ color: '#22204a', lineHeight: 21 }}>{round.speech}</Text>
            </View>
          )}
          <View>
            {a.rounds.length > 1 && <Text tone="amber" weight="black" size={12}>Decisão {s.r + 1} de {a.rounds.length}</Text>}
            <Text weight="black" size={17} style={{ lineHeight: 23 }}>{round.ask}</Text>
          </View>
          {round.options.map((o, k) => (
            <Pressable key={`${s.r}-${k}`} accessibilityRole="button" accessibilityHint={s.tried.includes(k) ? 'Você já tentou esta' : undefined} onPress={() => pick(k)}
              style={({ pressed }) => ({ borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 14, paddingVertical: 12, opacity: s.tried.includes(k) ? 0.5 : pressed ? 0.8 : 1 })}>
              <Text weight="bold" size={15}>{o.text}</Text>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

/** `SIM`: mexe nos controles e vê o resultado mudar. Os resultados já vêm prontos do conteúdo. */
export function LiveSim({ a, onEnd }: P<LiveSimActivity>) {
  const { api } = useSession();
  const media = useQuery({ queryKey: ['lesson-media', 'sim', a.sim], queryFn: () => api.lessonMedia.simulator(a.sim), staleTime: WEEK, gcTime: 60_000 });
  if (media.isPending) return <Loading />;
  if (media.isError) return <ErrorBox error={media.error} onRetry={() => void media.refetch()} />;
  return <Controls m={media.data} moves={a.moves} onEnd={onEnd} />;
}

const TONE = { ok: colors.green, warn: colors.amber, bad: colors.red };
function Controls({ m, moves, onEnd }: { m: SimMedia; moves: number; onEnd: (ok: boolean) => void }) {
  const [s, setS] = useState(() => startLiveSim(m));
  const f = simFrameOf(m, s);
  const picture = useMemo(() => simPicture(f), [f]);
  function settle(n: typeof s) {
    const e = settleLiveSim(n);
    setS(e);
    if (e.moves >= moves && s.moves < moves) onEnd(true);
  }
  return (
    <View style={{ gap: 12 }}>
      {!!m.note && <Text weight="bold" size={13} style={{ color: '#ffd23d', lineHeight: 18 }}>{m.note}</Text>}
      {m.controls.map((c, k) => (
        <Slider key={c.key} label={c.label} labels={c.labels} at={s.at[k]} onSlide={(to) => setS((p) => slideLiveSim(m, p, k, to))} onStep={(to) => settle(slideLiveSim(m, s, k, to))} onRelease={() => settle(s)} />
      ))}
      {!!f.big && (
        <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.06)', padding: 8 }}>
          <Text tone="muted" weight="black" size={12} style={{ textTransform: 'uppercase', textAlign: 'center' }}>{f.big.label}</Text>
          <Text weight="black" size={28} style={{ color: TONE[f.big.tone] ?? colors.ink, textAlign: 'center' }}>{f.big.value}</Text>
        </View>
      )}
      {!!picture && <LessonPicture html={picture} label={f.big ? `${f.big.label}: ${f.big.value}` : f.msg} />}
      {!!f.msg && <Text size={14} style={{ textAlign: 'center', lineHeight: 20 }}>{f.msg}</Text>}
      <Text tone="muted" size={13} style={{ textAlign: 'center' }}>{Math.min(s.moves, moves)} de {moves} ajustes</Text>
    </View>
  );
}

/** Controle de arrastar, com − e + para o ajuste fino. */
function Slider({ label, labels, at, onSlide, onStep, onRelease }: { label: string; labels: string[]; at: number; onSlide: (to: number) => void; onStep: (to: number) => void; onRelease: () => void }) {
  const [w, setW] = useState(0);
  const max = labels.length - 1;
  const KNOB = 26;
  const pct = max ? at / max : 0;
  const to = (x: number) => { if (w > KNOB) onSlide(((x - KNOB / 2) / (w - KNOB)) * max); };
  const step = (sign: string, name: string, by: number) => {
    const off = at + by < 0 || at + by > max;
    return <Pressable accessibilityRole="button" accessibilityLabel={`${name}: ${label}`} accessibilityState={{ disabled: off }} disabled={off} onPress={() => onStep(at + by)} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', opacity: off ? 0.3 : 1 }}><Text weight="black" size={22}>{sign}</Text></Pressable>;
  };
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Text size={14} style={{ color: '#d9d2e8', flexShrink: 1 }}>{label}</Text>
        <Text weight="black" size={15} style={{ flexShrink: 1, textAlign: 'right' }}>{labels[at]}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {step('−', 'Diminuir', -1)}
        <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: labels[at] }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => { const n = at + (e.nativeEvent.actionName === 'increment' ? 1 : -1); if (n >= 0 && n <= max) onStep(n); }}
          onLayout={(e) => setW(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
          onResponderGrant={(e) => to(e.nativeEvent.locationX)} onResponderMove={(e) => to(e.nativeEvent.locationX)} onResponderRelease={onRelease} onResponderTerminate={onRelease}
          style={{ flex: 1, height: 44, justifyContent: 'center' }}>
          <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.14)' }}><View style={{ height: 8, borderRadius: 4, width: `${pct * 100}%`, backgroundColor: '#2fc27a' }} /></View>
          <View pointerEvents="none" style={{ position: 'absolute', left: pct * Math.max(0, w - KNOB), width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: '#fff', borderWidth: 4, borderColor: '#2fc27a' }} />
        </View>
        {step('+', 'Aumentar', 1)}
      </View>
    </View>
  );
}
