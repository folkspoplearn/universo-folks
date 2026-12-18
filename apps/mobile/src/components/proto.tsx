/**
 * Peças do layout do protótipo do cliente (design: universo-folks-layout, estilos/universo-folks.css),
 * traduzidas para React Native. Cada componente diz a classe do protótipo que reproduz.
 */
import { useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import { PROTO_ICONS, planetSvg, protoShade, type PlanetVisual, type ProtoIcon } from '@folks/shared';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/lib/session';
import { Astronaut } from './space/astronaut';
import { Text } from './ui';

/** Cores do protótipo (:root). */
export const P = {
  bg: '#03040f', ink: '#f4f2ff', muted: '#aaa7d0', dim: '#7a77a3',
  glass: 'rgba(255,255,255,0.05)', glass2: 'rgba(255,255,255,0.1)', line: 'rgba(255,255,255,0.12)', line2: 'rgba(255,255,255,0.2)',
  amber: '#ffb020', amberD: '#c97f00', green: '#45d483', greenD: '#23a35c', red: '#ff5c6c', redD: '#cc3445',
  blue: '#3d8bff', blueD: '#2462c9', purple: '#9b7bff', pink: '#ff5fa2', gold: '#ffc83d',
} as const;

/** color-mix(in srgb, cor p%, transparent): a cor com opacidade p (0..1). */
export function alpha(hex: string, p: number) {
  const h = hex.replace('#', '').slice(0, 6);
  return `#${h}${Math.round(Math.max(0, Math.min(1, p)) * 255).toString(16).padStart(2, '0')}`;
}
/** color-mix(in srgb, a p%, b): mistura de duas cores sólidas. */
export function mixHex(a: string, b: string, p: number) {
  const x = (c: string) => [0, 2, 4].map((i) => parseInt(c.replace('#', '').slice(i, i + 2), 16));
  const [A, B] = [x(a), x(b)];
  return '#' + A.map((v, i) => Math.round(v * p + B[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
}

/** Ícone do protótipo (objeto IC). `color` pinta os que usam currentColor. */
export function Icon({ name, size = 18, color = P.ink, style }: { name: ProtoIcon; size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: size, height: size }, style]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><SvgXml xml={PROTO_ICONS[name]} width={size} height={size} color={color} /></View>;
}

let GID = 0;
/** Fundo em gradiente linear (como `linear-gradient(<ângulo>deg, ...)`), atrás do conteúdo. */
export function Gradient({ stops, angle = 180, radius = 0 }: { stops: [string, number][]; angle?: number; radius?: number }) {
  const id = useMemo(() => `g${GID++}`, []);
  const a = ((angle - 90) * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a) / 2, Math.sin(a) / 2];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1={0.5 - dx} y1={0.5 - dy} x2={0.5 + dx} y2={0.5 + dy}>
            {stops.map(([c, o], i) => <Stop key={i} offset={o} stopColor={c.slice(0, 7)} stopOpacity={c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1} />)}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** .tint: o brilho na cor do planeta no fundo das telas de planeta, trilha, aula e prática. */
export function Tint({ th, th2 }: { th: string; th2: string }) {
  const [a, b, c] = useMemo(() => [`t${GID++}`, `t${GID++}`, `t${GID++}`], []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={a} cx="0.85" cy="0" rx="0.9" ry="0.5" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={th} stopOpacity={0.3} /><Stop offset="0.72" stopColor={th} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={b} cx="0" cy="0.7" rx="0.7" ry="0.45" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={th2} stopOpacity={0.12} /><Stop offset="0.72" stopColor={th2} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={c} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={th} stopOpacity={0.1} /><Stop offset="0.6" stopColor={th} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${a})`} />
        <Rect width="100%" height="100%" fill={`url(#${b})`} />
        <Rect width="100%" height="100%" fill={`url(#${c})`} />
      </Svg>
    </View>
  );
}

/** .card: vidro com borda clara e cantos de 22. */
export function GlassCard({ style, children, ...p }: { style?: StyleProp<ViewStyle>; children?: ReactNode } & React.ComponentProps<typeof View>) {
  return <View {...p} style={[ps.card, style]}>{children}</View>;
}

type BtnKind = 'amber' | 'green' | 'red' | 'blue' | 'glass';
const BTN: Record<BtnKind, [string, string, string]> = {
  amber: [P.amber, P.amberD, '#3b2300'], green: [P.green, P.greenD, '#05301a'], red: [P.red, P.redD, '#fff'], blue: [P.blue, P.blueD, '#fff'], glass: ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.35)', P.ink],
};
/** .btn (e .green, .glass, .sm): botão com a "sombra" sólida embaixo que afunda ao tocar. */
export function Btn({ title, onPress, kind = 'amber', sm, colors, disabled, loading, right, style, label }: {
  title: string; onPress?: () => void; kind?: BtnKind; sm?: boolean; colors?: [string, string, string]; disabled?: boolean; loading?: boolean; right?: ReactNode; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const off = disabled || loading;
  const [c, cd, tc] = off ? ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.3)', P.dim] : colors ?? BTN[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!off, busy: !!loading }} disabled={off} onPress={onPress}
      style={({ pressed }) => [sm ? ps.btnSm : ps.btn, { backgroundColor: c, boxShadow: `0 ${pressed && !off ? 1 : 4}px 0 ${cd}`, transform: [{ translateY: pressed && !off ? 3 : 0 }] }, style]}>
      {loading ? <ActivityIndicator color={tc} /> : <Text weight="black" size={sm ? 14 : 16} style={{ color: tc }}>{title}</Text>}
      {!loading && right}
    </Pressable>
  );
}

/** .eyebrow: rótulo pequeno em caixa alta. */
export function Eyebrow({ children, color = P.amber, style }: { children: ReactNode; color?: string; style?: object }) {
  return <Text weight="black" size={12} style={[{ color, letterSpacing: 1.2, textTransform: 'uppercase' }, style]}>{children}</Text>;
}

/** .sech: título da seção com ação à direita. */
export function SecHead({ title, action, onAction, right }: { title: string; action?: string; onAction?: () => void; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
      <Text weight="black" size={22} style={{ letterSpacing: -0.2 }}>{title}</Text>
      {action ? <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}><Text weight="bold" size={14} style={{ color: P.amber }}>{action}</Text></Pressable> : right}
    </View>
  );
}

/** .seg / .seg3: seletor em pílulas (Para a vida · Para o trabalho · Para a escola). */
export function Seg<T extends string>({ options, value, onChange, small }: { options: { value: T; label: string; flex?: number }[]; value: T; onChange: (v: T) => void; small?: boolean }) {
  return (
    <View style={ps.seg} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: o.flex ?? 1, paddingVertical: 10, paddingHorizontal: small ? 4 : 10, borderRadius: 12, alignItems: 'center', backgroundColor: on ? '#fff' : 'transparent' }}>
            <Text weight="black" size={small ? 13 : 15} numberOfLines={1} style={{ color: on ? '#22204a' : P.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** .back: pílula de voltar com seta. */
export function Back({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={ps.back}>
      <Icon name="l" size={18} />
      <Text weight="bold" size={14}>{label}</Text>
    </Pressable>
  );
}

/** .bar: barra de progresso com o gradiente âmbar → ouro. */
export function Bar({ value, height = 8, colors = [P.amber, P.gold] }: { value: number; height?: number; colors?: [string, string] }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(v) }} style={{ height, borderRadius: height / 2, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
      {v > 0 && <View style={{ width: `${v}%`, height: '100%', borderRadius: height / 2, overflow: 'hidden' }}><Gradient angle={90} stops={[[colors[0], 0], [colors[1], 1]]} /></View>}
    </View>
  );
}

/** .tag (.t-free, .t-prem, .t-cert). */
export function Tag({ kind, children }: { kind?: 'free' | 'prem' | 'cert'; children: ReactNode }) {
  const [border, color] = kind === 'free' ? ['rgba(69,212,131,0.5)', '#7ff0b0'] : kind === 'prem' ? ['rgba(255,176,32,0.6)', '#ffcb6b'] : kind === 'cert' ? ['rgba(61,139,255,0.55)', '#9cc2ff'] : [P.line2, P.muted];
  return (
    <View style={{ alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, borderWidth: 1, borderColor: border }}>
      <Text weight="black" size={11} style={{ color, letterSpacing: 0.55, textTransform: 'uppercase' }}>{children}</Text>
    </View>
  );
}

/** Cores do tema do planeta (cols do protótipo): visual.colors, com reserva no themeColor. */
export function themeCols(p: { visual?: PlanetVisual | null; themeColor?: string | null } | null | undefined): string[] {
  const c = p?.visual?.colors?.filter(Boolean) ?? [];
  const base = c[0] ?? p?.themeColor ?? P.purple;
  return [base, c[1] ?? protoShade(base, -0.7), c[2] ?? protoShade(base, 0.6), c[3] ?? c[2] ?? protoShade(base, 0.3)];
}

/** Planeta 2D do protótipo (planetSVG). */
export function PlanetThumb({ visual, themeColor, size = 64, soon }: { visual?: PlanetVisual | null; themeColor?: string | null; size?: number; soon?: boolean }) {
  const xml = useMemo(() => planetSvg({ cols: themeCols({ visual, themeColor }), orb: visual?.orbitIcons, ring: visual?.ring !== false, soon }), [visual, themeColor, soon]);
  return <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><SvgXml xml={xml} width={size} height={size} /></View>;
}

/** .part (planetArt): o planeta com o astronauta do tema em pé em cima. */
export function PlanetArt({ visual, themeColor, size = 70, soon }: { visual?: PlanetVisual | null; themeColor?: string | null; size?: number; soon?: boolean }) {
  const r = visual?.ring !== false ? 0.195 : 0.23;
  const aw = size * 0.4;
  return (
    <View style={{ width: size, height: size * 1.2 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', left: 0, bottom: 0 }}><PlanetThumb visual={visual} themeColor={themeColor} size={size} soon={soon} /></View>
      <View style={{ position: 'absolute', left: size / 2 - aw / 2, top: size * (0.2 - r) }}><Astronaut look={visual?.look} width={aw} /></View>
    </View>
  );
}

const LOGO = require('../../assets/images/folks-logo.png');
/** .logo: a marca Folks Poplearning. */
export function Logo({ height = 40 }: { height?: number }) {
  return <Image source={LOGO} accessibilityLabel="Folks Poplearning" style={{ height, width: (height * 317) / 133 }} resizeMode="contain" />;
}

/** .pill: contador do topo. */
export function Pill({ icon, value, label }: { icon: ProtoIcon; value?: string | number; label: string }) {
  return (
    <View style={ps.pill} accessible accessibilityLabel={value != null ? `${label}: ${value}` : label}>
      <Icon name={icon} size={18} />
      {value != null && <Text weight="black" size={15}>{value}</Text>}
    </View>
  );
}

/** .omark: as iniciais da empresa num quadrado verde-azulado. */
function OrgMark({ name, size = 30 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁ-Ú]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || name.slice(0, 2).toUpperCase();
  return (
    <View accessible accessibilityLabel={name} style={{ width: size, height: size, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Gradient angle={135} stops={[['#2ec4b6', 0], ['#3d7bff', 1]]} />
      <Text weight="black" size={size * 0.36} style={{ color: '#fff', letterSpacing: -0.3 }}>{ini}</Text>
    </View>
  );
}

/** .hud: logo à esquerda; jornada (dias seguidos), XP e Premium (ou a marca da empresa) à direita. */
export function Hud({ streak, xp, premium, right }: { streak: number; xp: number; premium?: boolean; right?: ReactNode }) {
  const { api, context } = useSession();
  const inCompany = context?.mode === 'TENANT';
  const contexts = useQuery({ queryKey: ['contexts'], queryFn: () => api.auth.contexts(), enabled: inCompany, staleTime: 5 * 60_000 });
  const org = inCompany ? contexts.data?.find((c) => c.mode === 'TENANT' && c.tenantId === context?.tenantId)?.label : undefined;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <Logo />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Pill icon="fire" value={streak} label="Jornada: dias seguidos" />
        <Pill icon="xp" value={xp} label="XP" />
        {inCompany ? (org ? <OrgMark name={org} /> : null) : premium && <Pill icon="gem" label="Premium" />}
        {right}
      </View>
    </View>
  );
}

/** .thero: cabeçalho do planeta com gradiente da cor do tema. */
export function Hero({ a, b, name, desc, meta, art, tags, eyebrow = 'Planeta', compact, children }: {
  a: string; b: string; name: string; desc?: string | null; meta?: string; art: React.ReactNode; tags?: React.ReactNode; eyebrow?: string; compact?: boolean; children?: React.ReactNode;
}) {
  return (
    <View style={{ borderRadius: 26, boxShadow: `0 5px 0 ${mixHex(b.slice(0, 7), '#000000', 0.7)}` }}>
      <View style={{ borderRadius: 26, overflow: 'hidden', paddingVertical: compact ? 16 : 20, paddingHorizontal: compact ? 16 : 18, minHeight: compact ? 0 : 210, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Gradient angle={140} stops={[[a, 0], [b, 1]]} />
        <Stars />
        <View style={{ flex: 1, gap: 6, alignSelf: 'center' }}>
          <Eyebrow color="#ffffffd9">{eyebrow}</Eyebrow>
          <Text weight="black" size={compact ? 23 : 30} style={{ letterSpacing: -0.3, lineHeight: compact ? 27 : 35 }}>{name}</Text>
          {!!desc && <Text size={15} style={{ color: 'rgba(255,255,255,0.88)', lineHeight: 22 }}>{desc}</Text>}
          {!!meta && <Text weight="bold" size={13} style={{ color: '#fff', opacity: 0.9 }}>{meta}</Text>}
          {tags && <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{tags}</View>}
          {children}
        </View>
        <View style={{ width: compact ? 110 : 160, alignItems: 'center', justifyContent: 'flex-end', marginBottom: compact ? -16 : -20 }}>{art}</View>
      </View>
    </View>
  );
}

/** As estrelinhas do .thero::before e o brilho no canto. */
function Stars() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <SvgXml width="100%" height="100%" xml={`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs><radialGradient id="hl" cx="85%" cy="20%" r="40%"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#hl)"/><circle cx="20%" cy="30%" r="1.5" fill="#fff" fill-opacity=".6"/><circle cx="60%" cy="15%" r="1.5" fill="#fff" fill-opacity=".53"/><circle cx="45%" cy="70%" r="1" fill="#fff" fill-opacity=".53"/><circle cx="10%" cy="85%" r="1.5" fill="#fff" fill-opacity=".47"/></svg>`} />
    </View>
  );
}

/** .go: o "botão" pequeno do cartão (Começar, Continuar, Liberar, Em produção). */
export function GoChip({ label, kind = 'go' }: { label: string; kind?: 'go' | 'prem' | 'soon' }) {
  const st = kind === 'prem' ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,176,32,0.6)' } : kind === 'soon' ? { backgroundColor: 'rgba(255,255,255,0.08)' } : { backgroundColor: P.amber, boxShadow: `0 3px 0 ${P.amberD}` };
  const color = kind === 'prem' ? '#ffcb6b' : kind === 'soon' ? P.dim : '#3b2300';
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12 }, st]}>
      <Text weight="black" size={14} style={{ color }}>{label}</Text>
      {kind === 'go' && <Icon name="r" size={16} color={color} />}
    </View>
  );
}
/** .chip: pílula de filtro (a ativa em âmbar), com contador opcional (.n). */
export function Chip({ label, on, onPress, n }: { label: string; on: boolean; onPress: () => void; n?: number }) {
  const color = on ? '#3b2300' : P.muted;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? P.amber : P.glass, borderWidth: 1, borderColor: on ? P.amber : P.line2 }}>
      <Text weight="bold" size={14} style={{ color }}>{label}{n != null && <Text weight="bold" size={14} style={{ color, opacity: 0.7 }}> {n}</Text>}</Text>
    </Pressable>
  );
}

export const ps = StyleSheet.create({
  card: { backgroundColor: P.glass, borderWidth: 1, borderColor: P.line, borderRadius: 22 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'stretch', paddingVertical: 14, paddingHorizontal: 18, borderRadius: 16 },
  btnSm: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14 },
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 16, backgroundColor: P.glass, borderWidth: 1, borderColor: P.line },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 8, paddingLeft: 10, paddingRight: 14, borderRadius: 999, backgroundColor: P.glass, borderWidth: 1, borderColor: P.line },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, backgroundColor: P.glass, borderWidth: 1, borderColor: P.line },
});
