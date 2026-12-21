/**
 * Peças das telas de aula e prática do protótipo: .phead (X + .track + .narrbtn), .sdots, .nav2,
 * o cabeçalho de vitória (.winhero), os quadros de resultado (.kpis) e a jornada (streak()).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { AstroLook } from '@folks/shared';
import { Astronaut } from './space/astronaut';
import { SoundBars } from './sound/sound-button';
import { Btn, GlassCard, Gradient, Icon, P } from './proto';
import { Text } from './ui';
import type { useNarrator } from '@/lib/narrator';

/** .phead: sair (X), barra de progresso verde e, quando há narração, o alto-falante âmbar. */
export function PHead({ onExit, progress, right }: { onExit: () => void; progress: number; right?: ReactNode }) {
  const v = Math.max(0, Math.min(100, progress));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={onExit} accessibilityRole="button" accessibilityLabel="Sair" hitSlop={6} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="x" size={22} color={P.muted} />
      </Pressable>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }} style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
        {v > 0 && <View style={{ width: `${v}%`, height: '100%', borderRadius: 7, overflow: 'hidden' }}><Gradient angle={90} stops={[[P.green, 0], ['#9df0c0', 1]]} /></View>}
      </View>
      {right}
    </View>
  );
}

/** .narrbtn: alto-falante âmbar redondo (ouvir / parar a narração). */
export function NarrBtn({ narrator, text }: { narrator: ReturnType<typeof useNarrator>; text: string }) {
  if (!narrator.mode || !text) return null;
  const on = narrator.speaking;
  return (
    <Pressable onPress={() => (on ? narrator.stop() : void narrator.say(text))} accessibilityRole="button" accessibilityLabel={on ? 'Parar a narração' : 'Ouvir a narração'} hitSlop={6}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, marginLeft: 8, backgroundColor: P.amber, alignItems: 'center', justifyContent: 'center', boxShadow: `0 ${pressed ? 1 : 3}px 0 rgba(0,0,0,0.35)`, transform: [{ translateY: pressed ? 2 : 0 }] })}>
      {on ? <SoundBars on color="#3b2300" /> : <Icon name="speaker" size={22} />}
    </Pressable>
  );
}

/** .ouvchip: aviso acima da atividade em espera; tocar pula a explicação. */
export function ListenFirst({ onSkip }: { onSkip: () => void }) {
  return (
    <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel="Ouça a explicação. Pular"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 4, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,210,61,0.35)', backgroundColor: 'rgba(255,210,61,0.1)', opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}><SoundBars on color="#ffd23d" /></View>
      <Text weight="bold" size={14} style={{ flex: 1, color: '#ffe8a3' }}>Ouça a explicação</Text>
      <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, backgroundColor: 'rgba(255,210,61,0.16)' }}><Text weight="black" size={14} style={{ color: '#ffd23d' }}>Pular</Text></View>
    </Pressable>
  );
}

/** .sdots: um pontinho por tela, o da atual comprido. */
export function SDots({ n, i }: { n: number; i: number }) {
  if (n < 2) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={`Tela ${i + 1} de ${n}`}>
      {Array.from({ length: n }, (_, k) => <View key={k} style={{ width: k === i ? 20 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? P.amber : 'rgba(255,255,255,0.25)' }} />)}
    </View>
  );
}

/** .pdots2: as partes do texto já mostradas. */
export function PartDots({ n, i }: { n: number; i: number }) {
  if (n < 2) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 5, marginTop: -4, marginBottom: 6 }}>
      {Array.from({ length: n }, (_, k) => <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k <= i ? '#ffb020' : 'rgba(255,255,255,0.18)' }} />)}
    </View>
  );
}

/** .nav2: "Voltar" (vidro) à esquerda e o botão principal ocupando o resto. */
export function Nav2({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {onBack && <Btn kind="glass" title="Voltar" onPress={onBack} style={{ alignSelf: 'auto' }} />}
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/** .wflash: o clarão azul atrás do astronauta comemorando. */
export function Flash() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="wflash" cx="50%" cy="30%" r="60%">
            <Stop offset="0" stopColor="#6fe0ff" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#6fe0ff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#wflash)" />
      </Svg>
    </View>
  );
}

/** .winhero: astronauta comemorando, título brilhante e o XP subindo. */
export function WinHero({ title, xp, look }: { title: string; xp?: number; look?: AstroLook | null }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const tg = xp ?? 0;
    if (!tg) return;
    const st = Math.max(1, Math.ceil(tg / 20));
    let v = 0;
    const iv = setInterval(() => { v = Math.min(tg, v + st); setN(v); if (v >= tg) clearInterval(iv); }, 40);
    return () => clearInterval(iv);
  }, [xp]);
  return (
    <View style={{ alignItems: 'center', paddingTop: 8 }}>
      <Astronaut mood="celebrate" look={look} width={150} />
      <Text weight="black" size={34} accessibilityRole="header"
        style={{ textAlign: 'center', marginTop: 6, marginBottom: 4, color: '#e8f7ff', textShadowColor: 'rgba(80,200,255,0.9)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } }}>{title}</Text>
      {!!xp && (
        <View style={{ borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(255,176,32,0.5)', backgroundColor: 'rgba(255,176,32,0.14)', paddingVertical: 6, paddingHorizontal: 16 }}>
          <Text weight="black" size={20} style={{ color: P.amber }}>+{n} XP</Text>
        </View>
      )}
    </View>
  );
}

/** Tela cheia do fim (aula concluída, resultado, jornada): tudo centralizado, botão embaixo. */
export function EndScreen({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <View style={{ gap: 20 }}>
      <View style={{ alignItems: 'center', gap: 8 }}>{children}</View>
      <View style={{ gap: 12 }}>{actions}</View>
    </View>
  );
}

/** .kpis: XP, precisão e jornada. */
export function Kpis({ xp, accuracy, streak }: { xp?: number; accuracy: number; streak?: number }) {
  const box = (label: string, value: ReactNode) => (
    <GlassCard style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 6, borderRadius: 18, alignItems: 'center' }}>
      <Text weight="black" size={11} style={{ color: P.muted, letterSpacing: 0.9, textTransform: 'uppercase' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>{value}</View>
    </GlassCard>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
      {xp != null && box('XP', <><Icon name="xp" size={20} /><Text weight="black" size={22} style={{ color: P.gold }}>{xp}</Text></>)}
      {box('Precisão', <Text weight="black" size={22} style={{ color: P.green }}>{accuracy}%</Text>)}
      {streak != null && box('Jornada', <><Icon name="fire" size={20} /><Text weight="black" size={22} style={{ color: '#ff9a3d' }}>{streak}</Text></>)}
    </View>
  );
}

const DL = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
/** streak(): o foguete, o número de dias e a semana com os dias estudados. */
export function StreakView({ streak, days }: { streak: number; days: { date: string; xp: number }[] }) {
  const n = Math.max(1, streak);
  const studied = new Set(days.filter((d) => d.xp > 0).map((d) => d.date.slice(0, 10)));
  const today = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * 864e5);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { l: DL[d.getDay()], on: studied.has(key), today: i === 6 };
  });
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <View style={{ width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={120} height={120} style={StyleSheet.absoluteFill}>
          <Defs><RadialGradient id="stf" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#ff9a3d" stopOpacity={0.35} /><Stop offset="0.7" stopColor="#ff9a3d" stopOpacity={0} /></RadialGradient></Defs>
          <Rect width={120} height={120} fill="url(#stf)" />
        </Svg>
        <Icon name="fire" size={80} />
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text weight="black" size={72} style={{ color: '#ff9a3d', lineHeight: 76 }}>{n}</Text>
        <Text weight="black" size={20}>{n === 1 ? 'dia de jornada!' : 'dias de jornada!'}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
        {week.map((d, k) => (
          <View key={k} style={{ alignItems: 'center', gap: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: d.on ? '#ff9a3d' : 'rgba(255,255,255,0.08)', boxShadow: d.today ? '0 0 0 3px rgba(255,154,61,0.45)' : undefined }}>
              {d.on && <Text weight="black" size={16} style={{ color: '#1f0900' }}>✓</Text>}
            </View>
            <Text weight="black" size={12} style={{ color: '#ab9dbf' }}>{d.l}</Text>
          </View>
        ))}
      </View>
      <Text style={{ color: P.muted, textAlign: 'center' }}>{n === 1 ? 'Primeiro dia! Volte amanhã para a jornada crescer.' : `Você estudou ${n} dias seguidos. Volte amanhã para não perder a sequência.`}</Text>
    </View>
  );
}
