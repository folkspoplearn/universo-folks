import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, radius, speakable, type Token, type Tone } from '@folks/shared';
import { Text } from './ui';
import { TokenView } from './board';
import { useAutoSpeak, type useNarrator } from '@/lib/narrator';

/** onEnd avisa cada vez que a atividade chega ao fim: true = concluída; false = terminou sem atingir a meta (dá para tentar de novo). */
export type P<T> = { a: T; onEnd: (ok: boolean) => void };
/** narração do curso (Escola); sem ela, a atividade é só para ler */
export type Voice = { narrator?: ReturnType<typeof useNarrator> };

/**
 * Fala da atividade: cada passo novo no modo automático (o primeiro já foi dito pela tela) e o
 * retorno de cada toque em qualquer modo, como nas práticas.
 */
export function useVoice(narrator: Voice['narrator'], step: string, say: string) {
  const [first] = useState(step);
  const mute = { mode: null, speaking: false, say: async () => undefined, stop: () => undefined } as ReturnType<typeof useNarrator>;
  useAutoSpeak(narrator ?? mute, step, step === first ? '' : speakable(say));
  return (text: string) => { if (narrator?.mode) void narrator.say(speakable(text)); };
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

export const RoundHeader = ({ title, i, n }: { title: string; i: number; n: number }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
    <Text tone="muted" weight="black" size={11} style={{ flex: 1, textTransform: 'uppercase' }}>{title}</Text>
    {n > 1 && <Text tone="muted" weight="black" size={11}>{i + 1}/{n}</Text>}
  </View>
);

export function Tile({ t, onPress, color, size, disabled, selected, badge, fill }: { t: Token; onPress: () => void; color?: string; size: number; disabled?: boolean; selected?: boolean; badge?: number; fill?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${t.text}, par ${badge}` : t.text} accessibilityState={{ disabled: !!disabled, selected: !!selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 6, minWidth: 54, minHeight: 50, maxWidth: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, borderColor: color ? `${color}99` : colors.cardBorder, backgroundColor: fill && color ? `${color}26` : colors.bgElevated, opacity: pressed ? 0.8 : 1 })}>
      {!!badge && <Text tone="green" weight="black" size={12}>{badge}</Text>}
      <TokenView t={t} size={size} textSize={15} />
    </Pressable>
  );
}
