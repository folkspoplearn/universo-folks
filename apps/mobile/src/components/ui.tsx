import { createContext, useContext, useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text as RNText, View, type PressableProps, type ScrollViewInstance, type TextProps, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { badgeColor, badgeLabel, colors, errorMessage } from '@folks/shared';
import { useQueryClient } from '@tanstack/react-query';
import { SpaceBackground } from './space/space-background';
import { RefreshableScroll } from './pull-refresh';
import { checkAppUpdate } from '../lib/pwa';

/** Fontes carregadas no _layout (Plus Jakarta Sans, como no protótipo). */
export const F = { medium: 'PlusJakartaSans_500Medium', semibold: 'PlusJakartaSans_600SemiBold', bold: 'PlusJakartaSans_700Bold', black: 'PlusJakartaSans_800ExtraBold' };

type Tone = 'ink' | 'muted' | 'dim' | 'amber' | 'green' | 'red' | 'blue' | 'purple';
export function Text({ style, tone = 'ink', weight = 'medium', size = 15, ...p }: TextProps & { tone?: Tone; weight?: keyof typeof F; size?: number }) {
  return <RNText {...p} style={[{ color: colors[tone], fontFamily: F[weight], fontSize: size }, style]} />;
}

/**
 * Tela com o fundo escuro do protótipo. Com rolagem, tem "puxe para atualizar": recarrega os dados
 * da tela e, no PWA, confere se saiu versão nova do app. refresh={false} desliga (login, player da etapa).
 */
const ScrollRef = createContext<React.RefObject<ScrollViewInstance | null> | null>(null);
/** Volta a tela ao topo quando `key` muda (ex.: próxima questão da prova). */
export function useScrollTop(key: unknown) {
  const ref = useContext(ScrollRef);
  useEffect(() => { ref?.current?.scrollTo({ y: 0, animated: false }); }, [ref, key]);
}

export function Screen({ children, scroll = true, padded = true, refresh = true, wrap = false, background }: { children: React.ReactNode; scroll?: boolean; padded?: boolean; refresh?: boolean; /** .wrap do protótipo: 20 entre os blocos */ wrap?: boolean; /** camada de fundo extra (ex.: .tint do planeta) */ background?: React.ReactNode }) {
  const qc = useQueryClient();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const inner = <View style={[padded ? s.padded : undefined, wrap ? s.wrap : undefined]}>{children}</View>;
  const onRefresh = async () => {
    if (await checkAppUpdate()) return; // versão nova: a página recarrega
    await qc.refetchQueries({ type: 'active' });
  };
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <SpaceBackground />
      {background}
      {scroll ? <ScrollRef.Provider value={scrollRef}><RefreshableScroll scrollRef={scrollRef} onRefresh={refresh ? onRefresh : undefined} contentContainerStyle={{ paddingBottom: 32, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{inner}</RefreshableScroll></ScrollRef.Provider> : inner}
    </SafeAreaView>
  );
}

export function Card({ style, ...p }: ViewProps) {
  return <View {...p} style={[s.card, style]} />;
}

export function Button({ title, onPress, loading, disabled, variant = 'primary', style }: { title: string; onPress?: PressableProps['onPress']; loading?: boolean; disabled?: boolean; variant?: 'primary' | 'ghost'; style?: ViewProps['style'] }) {
  const off = disabled || loading;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!loading }} onPress={onPress} disabled={off}
      style={({ pressed }) => [variant === 'primary' ? s.btn : s.btnGhost, pressed && !off && { transform: [{ translateY: 3 }], shadowOffset: { width: 0, height: 1 } }, off && { opacity: 0.6 }, style]}>
      {loading ? <ActivityIndicator color={variant === 'primary' ? colors.onAmber : colors.ink} /> : <Text weight="black" size={16} style={{ color: variant === 'primary' ? colors.onAmber : colors.ink }}>{title}</Text>}
    </Pressable>
  );
}

export function Progress({ value, color = colors.amber, height = 8 }: { value: number; color?: string; height?: number }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }} style={{ height, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
      <View style={{ width: `${v}%`, height: '100%', backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function Badge({ code }: { code: string }) {
  const c = badgeColor[code] ?? colors.dim;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: `${c}22`, borderWidth: 1, borderColor: `${c}55` }}>
      <Text weight="black" size={10} style={{ color: c, letterSpacing: 0.5 }}>{(badgeLabel[code] ?? code).toUpperCase()}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ paddingVertical: 48, alignItems: 'center' }}><ActivityIndicator color={colors.amber} size="large" /></View>;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Card style={{ borderColor: `${colors.red}66`, backgroundColor: `${colors.red}1a` }}>
      <Text tone="red" weight="bold">{errorMessage(error)}</Text>
      {onRetry && <Pressable onPress={onRetry} accessibilityRole="button"><Text weight="bold" style={{ marginTop: 8, textDecorationLine: 'underline' }}>Tentar de novo</Text></Pressable>}
    </Card>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  padded: { paddingHorizontal: 16, paddingTop: 14 },
  wrap: { gap: 20 },
  card: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: 16 },
  btn: { backgroundColor: colors.amber, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', shadowColor: colors.amberDark, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 0, shadowOffset: { width: 0, height: 4 } },
  input: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 14, color: colors.ink, fontFamily: F.semibold, fontSize: 16 },
});
