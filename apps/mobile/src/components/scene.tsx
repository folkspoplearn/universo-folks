import { Pressable, ScrollView, Text as RNText, View } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import { characterArt, colors, moodOf, pieSlices, radius, sceneLabel, sheetView, type CharacterMood, type PublicScene, type SceneReaction, type SceneResult, type SheetView } from '@folks/shared';
import { Text } from './ui';

/** Personagem do cliente (desenho fixo do pacote compartilhado). */
function Avatar({ who, mood, size }: { who?: string; mood?: CharacterMood; size: number }) {
  const art = characterArt(who, mood);
  if (!art) return null;
  return <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: size, height: size, borderRadius: 18, overflow: 'hidden', backgroundColor: `${colors.purple}40` }}><SvgXml xml={art} width={size} height={size} /></View>;
}

export function Bubble({ who, mood, label, small, children }: { who?: string; mood?: CharacterMood; label?: string; small?: boolean; children: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
      <Avatar who={who} mood={mood} size={small ? 54 : 80} />
      <View style={{ flex: 1, gap: 4 }}>
        {!!label && <Text tone="muted" weight="bold" size={12}>{label}</Text>}
        <View style={{ borderRadius: 18, borderBottomLeftRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 11 }}>
          <Text weight="bold" size={small ? 14 : 16}>{children}</Text>
        </View>
      </View>
    </View>
  );
}

/** Antes da resposta: quem fala, o que diz e, no Excel, a planilha do jeito que está (igual à web). */
export function QuestionScene({ scene }: { scene?: PublicScene }) {
  if (!scene) return null;
  return (
    <View style={{ gap: 14, marginTop: 12, marginBottom: 6 }}>
      <Bubble who={scene.who} label={sceneLabel(scene)}>{scene.says}</Bubble>
      {scene.sheet && <Sheet view={sheetView(scene.sheet)} />}
    </View>
  );
}

/** Depois da correção: como a conversa seguiu (com a satisfação do cliente) ou a prova na planilha. */
export function SceneOutcome({ scene, result }: { scene?: PublicScene; result?: SceneResult }) {
  if (!scene || !result) return null;
  if (result.kind === 'SHEET') {
    return (
      <View style={{ marginTop: 12, gap: 8 }}>
        <Text tone="amber" weight="black" size={11}>VEJA NA PLANILHA</Text>
        <Sheet view={sheetView(result.sheet)} />
        {!!result.caption && <Text tone="muted" size={13}>{result.caption}</Text>}
      </View>
    );
  }
  return (
    <View style={{ marginTop: 12, gap: 16 }}>
      {result.chosen && <Reaction title="COMO A CONVERSA SEGUE" who={scene.who} r={result.chosen} />}
      {result.best && <Reaction title="O CAMINHO QUE FUNCIONA" who={scene.who} r={result.best} />}
      {!!result.principle && <View style={{ borderRadius: radius.md, backgroundColor: `${colors.amber}1a`, padding: 12 }}><Text tone="amber" weight="bold" size={14}>💡 {result.principle}</Text></View>}
    </View>
  );
}

function Reaction({ title, who, r }: { title: string; who?: string; r: SceneReaction }) {
  const sat = r.satisfaction;
  return (
    <View style={{ gap: 8 }}>
      <Text tone="muted" weight="black" size={11}>{title}</Text>
      <View style={{ alignSelf: 'flex-end', maxWidth: '90%', borderRadius: 18, borderBottomRightRadius: 4, backgroundColor: `${colors.amber}33`, paddingHorizontal: 14, paddingVertical: 10 }}><Text weight="bold" size={14}>{r.text}</Text></View>
      {!!r.reaction && <Bubble who={who} mood={moodOf(sat)} small>{r.reaction}</Bubble>}
      {sat !== undefined && (
        <View accessible accessibilityLabel={`Satisfação do cliente: ${sat}%`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text tone="muted" weight="bold" size={12}>Satisfação</Text>
          <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <View style={{ width: `${sat}%`, height: 8, borderRadius: 4, backgroundColor: sat >= 70 ? colors.green : sat >= 45 ? colors.amber : colors.red }} />
          </View>
          <Text tone="muted" weight="bold" size={12}>{sat}%</Text>
        </View>
      )}
      {!!r.why && <Text tone="muted" size={13}>{r.why}</Text>}
    </View>
  );
}

const INK = '#1b1f2a', LINE = '#d5d9e2', HEAD = '#eceff5', SOFT = '#5b6377', GREEN = '#107c41';
const MARK = { ok: '#c9f2dc', bad: '#ffd3d8', range: '#d6e6ff' };
const ROW_H = 32;

/** O que acontece ao tocar na planilha interativa (sem isso, ela é só de leitura). */
export interface SheetHandlers { cell: (ref: string) => void; column: (letter: string) => void; row: (n: number) => void }

/** Planilha clara como a de verdade. Rola para o lado quando não cabe. */
export function Sheet({ view: v, on, heights, freezeTop }: { view: SheetView; on?: SheetHandlers; heights?: Record<number, number>; freezeTop?: boolean }) {
  const w = (chars: number) => Math.max(44, chars * 7.6 + 10);
  const head = (t: string, width: number, key: string) => (
    <Pressable key={key} disabled={!on || !t} accessibilityRole={on && t ? 'button' : undefined} accessibilityLabel={on && t ? `Selecionar a coluna ${t}` : undefined} onPress={() => on?.column(t)} style={{ width, height: ROW_H - 6, borderWidth: 0.5, borderColor: LINE, backgroundColor: HEAD, alignItems: 'center', justifyContent: 'center' }}><RNText style={{ fontSize: 11, fontWeight: '700', color: SOFT }}>{t}</RNText></Pressable>
  );
  const line = (r: SheetView['rows'][number]) => {
    const height = ROW_H * (heights?.[r.n] ?? 1);
    return (
      <View key={r.n} style={{ flexDirection: 'row' }}>
        <Pressable disabled={!on} accessibilityRole={on ? 'button' : undefined} accessibilityLabel={on ? `Selecionar a linha ${r.n}` : undefined} onPress={() => on?.row(r.n)} style={{ width: 30, height, borderWidth: 0.5, borderColor: LINE, backgroundColor: HEAD, alignItems: 'center', justifyContent: 'center' }}><RNText style={{ fontSize: 11, fontWeight: '700', color: SOFT }}>{r.n}</RNText></Pressable>
        {r.cells.map((c, k) => (
          <Pressable key={c.ref} disabled={!on} accessible accessibilityRole={on ? 'button' : undefined} accessibilityState={on ? { selected: c.selected } : undefined} accessibilityLabel={`${c.ref}: ${c.text || 'vazia'}`} onPress={() => on?.cell(c.ref)}
            style={{ width: w(v.columns[k].width), height, justifyContent: 'center', paddingHorizontal: 6, borderWidth: c.selected ? 2 : c.border ? 1 : 0.5, borderColor: c.selected ? GREEN : c.border ? INK : LINE, backgroundColor: c.mark ? MARK[c.mark] : '#fff' }}>
            <RNText numberOfLines={1} style={{ color: INK, fontSize: c.big ? 16 : 13, fontWeight: c.bold ? '800' : '500', fontStyle: c.italic ? 'italic' : 'normal', textAlign: c.align }}>{c.text}</RNText>
          </Pressable>
        ))}
      </View>
    );
  };
  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff' }}>
      {v.file && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: GREEN, paddingHorizontal: 10, paddingVertical: 6 }}>
          <RNText style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{v.file.name}</RNText><RNText style={{ color: '#fff', fontSize: 12 }}>{v.file.saved ? 'Salvo' : 'Não salvo'}</RNText>
        </View>
      )}
      {v.formula && !on && (
        <View style={{ flexDirection: 'row', gap: 10, backgroundColor: '#f4f6fa', borderBottomWidth: 1, borderColor: LINE, paddingHorizontal: 10, paddingVertical: 6 }}>
          <RNText style={{ color: INK, fontSize: 12, fontWeight: '800' }}>{v.formula.ref}</RNText><RNText style={{ color: SOFT, fontSize: 12 }}>fx</RNText><RNText style={{ color: INK, fontSize: 12, flex: 1 }}>{v.formula.text}</RNText>
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator keyboardShouldPersistTaps="handled">
        <View>
          <View style={{ flexDirection: 'row' }}>{head('', 30, 'canto')}{v.columns.map((c) => head(c.letter, w(c.width), c.letter))}</View>
          {freezeTop && v.rows[0] && line(v.rows[0])}
          {freezeTop ? <ScrollView nestedScrollEnabled style={{ maxHeight: ROW_H * 8 }}>{v.rows.slice(1).map(line)}</ScrollView> : v.rows.map(line)}
        </View>
      </ScrollView>
      {v.chart && (
        <View style={{ borderTopWidth: 1, borderColor: LINE, padding: 12, gap: 8 }}>
          {!!v.chart.title && <RNText style={{ color: INK, fontSize: 13, fontWeight: '800', textAlign: 'center' }}>{v.chart.title}</RNText>}
          {!!v.chart.legend && v.chart.type === 'col' && <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}><View style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: v.chart.items[0].color }} /><RNText style={{ color: INK, fontSize: 11 }}>{v.chart.legend}</RNText></View>}
          {v.chart.type === 'col' ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 10, height: 140 }}>
              {v.chart.items.map((i, k) => (
                <View key={k} style={{ width: 52, alignItems: 'center', gap: 3 }}>
                  {v.chart!.labels && <RNText style={{ color: INK, fontSize: 10, fontWeight: '700' }}>{i.text}</RNText>}
                  <View style={{ width: '100%', height: Math.max(2, i.pct), backgroundColor: i.color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                  <RNText numberOfLines={1} style={{ color: INK, fontSize: 10 }}>{i.label}</RNText>
                </View>
              ))}
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              <Svg width={120} height={120} viewBox="0 0 100 100">{pieSlices(v.chart.items).map((sl, k) => <Path key={k} d={sl.d} fill={sl.color} stroke="#fff" />)}</Svg>
              <View style={{ gap: 4 }}>
                {v.chart.items.map((i, k) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ width: 11, height: 11, borderRadius: 2, backgroundColor: i.color }} />
                    <RNText style={{ color: INK, fontSize: 12 }}>{i.label}{v.chart!.labels ? `  ${Math.round(i.share * 100)}%` : ''}</RNText>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
      {v.notes.length > 0 && <View style={{ backgroundColor: '#f4f6fa', borderTopWidth: 1, borderColor: LINE, paddingHorizontal: 10, paddingVertical: 5 }}><RNText style={{ color: SOFT, fontSize: 11 }}>{v.notes.join(' · ')}</RNText></View>}
    </View>
  );
}
