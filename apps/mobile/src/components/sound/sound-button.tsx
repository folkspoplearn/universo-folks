import { useEffect } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, cancelAnimation } from 'react-native-reanimated';
import { PROTO_ICONS, colors, type SoundSpec } from '@folks/shared';
import { SvgXml } from 'react-native-svg';
import { useStill } from '@/lib/motion';
import { Text } from '@/components/ui';

/** Barrinhas de equalizador que pulam enquanto o som toca. */
export function SoundBars({ on, color = colors.amber }: { on: boolean; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 18 }}>
      {[0, 1, 2, 3].map((i) => <Bar key={i} i={i} on={on} color={color} />)}
    </View>
  );
}
function Bar({ i, on, color }: { i: number; on: boolean; color: string }) {
  const still = useStill();
  const h = useSharedValue(0.35);
  useEffect(() => {
    if (!on || still) { cancelAnimation(h); h.value = withTiming(0.35, { duration: 150 }); return; }
    const d = 260 + i * 70;
    h.value = withRepeat(withSequence(withTiming(1, { duration: d, easing: Easing.inOut(Easing.quad) }), withTiming(0.25, { duration: d, easing: Easing.inOut(Easing.quad) })), -1, false);
  }, [on, still, i, h]);
  const st = useAnimatedStyle(() => ({ height: 18 * h.value }));
  return <Animated.View style={[{ width: 4, borderRadius: 2, backgroundColor: color }, st]} />;
}

/**
 * Botão "ouvir" de uma tela de aula ou questão (como os .demo do protótipo):
 * rótulo, legenda e as barrinhas animadas enquanto toca. Tocar de novo enquanto toca, para.
 */
export function SoundButton({ label, caption, playing, onPress, big, style }: { label: string; caption?: string; spec?: SoundSpec; playing: boolean; onPress: () => void; big?: boolean; style?: ViewStyle }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={playing ? `Parar: ${label}` : `Ouvir: ${label}`}
      accessibilityState={{ busy: playing }}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingVertical: big ? 14 : 10, paddingHorizontal: 12, borderRadius: 14,
        backgroundColor: playing ? 'rgba(61,139,255,0.12)' : 'rgba(255,255,255,0.05)',
        borderWidth: 1, borderColor: playing ? colors.blue : 'rgba(255,255,255,0.12)',
      }, pressed && { transform: [{ scale: 0.98 }] }, style]}>
      <View style={{ width: big ? 48 : 42, height: big ? 48 : 42, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', boxShadow: `0 3px 0 ${colors.blueDark}` }}>
        {playing ? <SoundBars on color="#fff" /> : <SvgXml xml={PROTO_ICONS.speaker} width={22} height={22} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text weight="bold" size={big ? 16 : 15}>{label}</Text>
        {caption ? <Text weight="semibold" size={13} style={{ color: colors.dim }}>{caption}</Text> : null}
      </View>
    </Pressable>
  );
}
