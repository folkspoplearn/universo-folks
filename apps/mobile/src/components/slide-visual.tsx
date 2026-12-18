import { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { slideVisual, type Run } from '@folks/shared';
import { Text } from './ui';
import { P } from './proto';

/** Trechos com destaque: <b> ouro, <span> ciano, <small> menor. */
function Runs({ runs, size, color, center }: { runs: Run[]; size: number; color?: string; center?: boolean }) {
  return (
    <Text weight="black" size={size} style={{ color: color ?? P.ink, textAlign: center ? 'center' : undefined, lineHeight: size * 1.3 }}>
      {runs.map((r, k) => <Text key={k} weight="black" size={r.small ? Math.round(size * 0.8) : size} style={{ color: r.b ? (color ? P.gold : '#ffd23d') : r.cyan ? '#7fd8ff' : color ?? P.ink }}>{r.t}</Text>)}
    </Text>
  );
}

/** Visual da tela da aula: figura (svg.vis), legenda (.vcap), fichas (.vchips) e fórmula (.keq). */
export function SlideVisual({ html }: { html?: string | null }) {
  const blocks = useMemo(() => slideVisual(html), [html]);
  const { width } = useWindowDimensions();
  if (!blocks.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {blocks.map((b, k) => {
        if (b.kind === 'svg') {
          const vb = b.svg.match(/viewBox="[\d.\s-]*?\s([\d.]+)\s([\d.]+)"/);
          const ratio = vb ? Number(vb[2]) / Number(vb[1]) : 0.75;
          const w = Math.min(b.maxWidth ?? 9999, width - 72);
          return <View key={k} style={{ alignSelf: 'center', marginTop: 6 }}><SvgXml xml={b.svg} width={w} height={w * ratio} /></View>;
        }
        if (b.kind === 'cap') return <View key={k} style={{ marginTop: 2 }}><Text size={15} style={{ color: P.muted, textAlign: 'center' }}>{b.runs.map((r, j) => <Text key={j} size={15} weight={r.b ? 'black' : 'medium'} style={{ color: r.b ? P.gold : P.muted }}>{r.t}</Text>)}</Text></View>;
        if (b.kind === 'chips') return (
          <View key={k} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 4 }}>
            {b.chips.map((c, j) => <View key={j} style={{ paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}><Text weight="bold" size={15}>{c.map((r, i) => <Text key={i} weight={r.b ? 'black' : 'bold'} size={15} style={{ color: r.b ? P.gold : P.ink }}>{r.t}</Text>)}</Text></View>)}
          </View>
        );
        if (b.kind === 'keq') return <View key={k} style={{ marginVertical: 10, gap: 2 }}>{b.lines.map((l, j) => <Runs key={j} runs={l} size={b.small ? 20 : 26} center />)}</View>;
        return <Text key={k} style={{ color: '#cfcdf0', textAlign: 'center' }}>{b.text}</Text>;
      })}
    </View>
  );
}
