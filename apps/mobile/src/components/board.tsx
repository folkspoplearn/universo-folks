import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { colors, type Board, type Token } from '@folks/shared';
import { Text } from './ui';

const DARK = '#1d2433';

/** Figura (com o nome para o leitor de tela) ou texto. */
export function TokenView({ t, size = 80, textSize = 16 }: { t: Token; size?: number; textSize?: number }) {
  if (!t.svg) return <Text weight="black" size={textSize} style={{ textAlign: 'center', flexShrink: 1 }}>{t.text}</Text>;
  const w = size * Math.min(t.scale ?? 1, 1.1);
  return <View accessible accessibilityRole="image" accessibilityLabel={t.text} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}><SvgXml xml={t.svg} width={w} height={w} /></View>;
}

const LOOK = {
  plain: { size: 21, color: colors.ink, box: undefined },
  card: { size: 21, color: DARK, box: { backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12 } },
  paper: { size: 17, color: '#3b2300', box: { backgroundColor: '#fff8d6', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 14, minWidth: 190 } },
  op: { size: 28, color: colors.amber, box: undefined },
  small: { size: 12, color: colors.muted, box: undefined },
  big: { size: 68, color: colors.amber, box: undefined },
} as const;
const BALLOON = {
  talk: { name: 'fala', box: { borderRadius: 14, borderWidth: 2, borderColor: DARK } },
  think: { name: 'pensamento', box: { borderRadius: 24, borderWidth: 2, borderStyle: 'dotted', borderColor: DARK } },
  shout: { name: 'grito', box: { borderRadius: 3, borderWidth: 3, borderColor: '#c4261d' } },
} as const;
const NEST = [colors.blue, colors.amber, colors.green];
const center = { alignItems: 'center', justifyContent: 'center' } as const;

/** Quadro da pergunta (Escola), igual à web: as caixas vêm prontas do pacote compartilhado (board.ts). */
export function BoardView({ b }: { b: Board }) {
  switch (b.t) {
    case 'svg':
      return (
        <View accessible={!!b.label} accessibilityRole={b.label ? 'image' : undefined} accessibilityLabel={b.label} style={{ alignSelf: 'center', width: b.w, maxWidth: '100%', aspectRatio: 1 / b.ratio, opacity: b.faded ? 0.22 : 1 }}>
          <SvgXml xml={b.svg} width="100%" height="100%" />
        </View>
      );
    case 'text': {
      const l = LOOK[b.look];
      return <View style={[{ alignSelf: 'center', maxWidth: '100%' }, l.box]}><Text weight="black" size={l.size} style={{ color: l.color, lineHeight: l.size * 1.4, textAlign: b.look === 'paper' ? 'left' : 'center' }}>{b.text}</Text></View>;
    }
    case 'col': return <View style={{ gap: 10, alignItems: 'center' }}>{b.items.map((x, k) => <BoardView key={k} b={x} />)}</View>;
    case 'row': return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, ...center }}>{b.items.map((x, k) => <BoardView key={k} b={x} />)}</View>;
    case 'group': return <View style={{ borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.cardBorder, backgroundColor: 'rgba(255,255,255,0.05)', padding: 6 }}>{b.items.map((x, k) => <BoardView key={k} b={x} />)}</View>;
    case 'grid':
      return (
        <View style={{ alignSelf: 'center', width: b.cols * (b.cell + 4), flexDirection: 'row', flexWrap: 'wrap' }}>
          {b.items.map((x, k) => (
            <View key={k} style={{ width: b.cell, height: b.cell, margin: 2, borderRadius: 8, backgroundColor: b.marks?.includes(k) ? `${colors.amber}40` : b.lined ? `${colors.blue}1f` : undefined, ...center }}>
              {x && <BoardView b={x.t === 'svg' ? { ...x, w: b.cell } : x} />}
            </View>
          ))}
        </View>
      );
    case 'bars':
      return (
        <View style={{ alignSelf: 'center', maxWidth: '100%', borderRadius: 16, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12 }}>
          {!!b.title && <Text weight="black" size={13} style={{ color: DARK, textAlign: 'center', marginBottom: 6 }}>{b.title}</Text>}
          <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'center' }}>
            {b.bars.map((x, k) => (
              <View key={k} style={{ alignItems: 'center' }}>
                <View style={{ height: 130, justifyContent: 'flex-end', alignItems: 'center' }}><Text weight="black" style={{ color: DARK }}>{x.value}</Text><View style={{ width: 34, height: x.pct, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: '#3d8bff' }} /></View>
                <View style={{ borderTopWidth: 2, borderColor: DARK, paddingTop: 4, minWidth: 46, alignItems: 'center' }}>{x.icon && <BoardView b={x.icon} />}</View>
              </View>
            ))}
          </View>
        </View>
      );
    case 'legend':
      return (
        <View style={{ alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderRadius: 14, backgroundColor: '#fff', padding: 10, ...center }}>
          {b.items.map((x, k) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{!!x.color && <View style={{ width: 20, height: 15, borderRadius: 4, backgroundColor: x.color }} />}<Text weight="black" style={{ color: DARK }}>{x.text}</Text></View>)}
        </View>
      );
    case 'table':
      return <View style={{ alignSelf: 'center' }}>{b.rows.map((r, k) => <View key={k} style={{ flexDirection: 'row' }}>{r.map((c, j) => <View key={j} style={{ minWidth: 90, borderWidth: 1, borderColor: colors.cardBorder, paddingHorizontal: 12, paddingVertical: 5 }}><Text weight="black">{c}</Text></View>)}</View>)}</View>;
    case 'color': return <View style={{ alignSelf: 'center', width: 90, height: 90, borderRadius: 20, borderWidth: 3, borderColor: '#fff', backgroundColor: b.color }} />;
    case 'comic':
      return (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {b.panels.map((p, k) => (
            <View key={k} style={{ flex: 1, minHeight: 170, justifyContent: 'space-between', gap: 6, overflow: 'hidden', borderRadius: 12, borderWidth: 2, borderColor: DARK, backgroundColor: '#dff1ff' }}>
              {!!p.caption && <View style={{ backgroundColor: '#ffd23d', padding: 3 }}><Text weight="black" size={10} style={{ color: DARK, textAlign: 'center' }}>{p.caption}</Text></View>}
              {!!p.balloon && <View accessible accessibilityLabel={`${BALLOON[p.shape].name}: ${p.balloon}`} style={[{ margin: 4, backgroundColor: p.blank ? '#ffe08a' : '#fff', paddingHorizontal: 5, paddingVertical: 6 }, BALLOON[p.shape].box]}><Text weight="black" size={p.blank ? 20 : 11} style={{ color: DARK, textAlign: 'center' }}>{p.balloon}</Text></View>}
              {!!p.sound && <Text weight="black" size={15} style={{ color: '#c4261d', textAlign: 'center', transform: [{ rotate: '-6deg' }] }}>{p.sound}</Text>}
              <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 'auto' }}>{p.who.map((t, j) => <TokenView key={j} t={t} size={p.who.length > 1 ? 44 : 62} />)}</View>
            </View>
          ))}
        </View>
      );
    case 'nest': {
      const level = (k: number): React.ReactNode => (k >= b.names.length ? null : <View style={{ borderRadius: 14, borderWidth: 2, borderColor: NEST[k % 3], backgroundColor: k === b.on ? 'rgba(255,255,255,0.15)' : undefined, padding: 8, gap: 6 }}><Text weight="black" style={{ textAlign: 'center' }}>{b.names[k]}</Text>{level(k + 1)}</View>);
      return <View style={{ alignSelf: 'center', width: 270, maxWidth: '100%' }}>{level(0)}</View>;
    }
  }
}
