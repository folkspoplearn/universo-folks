import { useState } from 'react';
import { Pressable, Text as RNText, TextInput, View } from 'react-native';
import { SHEET_TOOLS, barText, colors, filterValues, printPreview, radius, sheetAct, sheetFinished, simView, startSheet, type SheetAction, type SheetSim, type SheetTask } from '@folks/shared';
import { Text } from './ui';
import { Bubble, Sheet } from './scene';

const INK = '#1b1f2a', LINE = '#c5cbd8', GREEN = '#107c41';
function Btn({ title, label, on, solid, disabled, onPress, style }: { title: string; label?: string; on?: boolean; solid?: boolean; disabled?: boolean; onPress: () => void; style?: object }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ selected: !!on, disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ minWidth: 40, alignItems: 'center', borderRadius: 8, borderWidth: 1, borderColor: on || solid ? GREEN : LINE, backgroundColor: solid ? GREEN : on ? '#c9f2dc' : '#fff', paddingHorizontal: 10, paddingVertical: 9, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 })}>
      <RNText style={[{ color: solid ? '#fff' : INK, fontSize: 14, fontWeight: '700' }, style]}>{title}</RNText>
    </Pressable>
  );
}
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' } as const;
const panel = { gap: 10, borderRadius: 10, borderWidth: 1, borderColor: LINE, backgroundColor: '#fff', padding: 10 } as const;
const input = { flex: 1, minWidth: 120, borderWidth: 1, borderColor: LINE, borderRadius: 8, backgroundColor: '#fff', color: INK, fontSize: 16, paddingHorizontal: 10, paddingVertical: 8 } as const;

/** Planilha interativa, igual à web: a regra toda está em packages/shared/src/sheet-sim.ts. */
export function SheetPlayer({ task: t, onEnd }: { task: SheetTask; onEnd: (ok: boolean) => void }) {
  const [s, setS] = useState(() => startSheet(t));
  const [hint, setHint] = useState(-1);
  const done = sheetFinished(t, s);
  const step = t.steps[s.step];
  function act(a: SheetAction) {
    const n = sheetAct(t, s, a);
    setS(n);
    if (!done && sheetFinished(t, n)) onEnd(true);
  }
  const typing = !t.noType;
  const filter = filterValues(s);
  return (
    <View style={{ gap: 12 }}>
      {t.who && <Bubble who={t.who.cast} label={t.who.label} small mood={done ? 'happy' : undefined}>{done ? (t.who.thanks ?? t.who.ask) : t.who.ask}</Bubble>}
      <View accessibilityLiveRegion="polite" style={{ borderRadius: radius.md, backgroundColor: done ? `${colors.green}26` : `${colors.amber}1a`, padding: 12, gap: 4 }}>
        {done ? <><Text tone="green" weight="black">Planilha pronta!</Text>{!!t.fb && <Text size={14}>{t.fb}</Text>}</> : (
          <>
            {t.steps.length > 1 && <Text tone="amber" weight="black" size={11}>PASSO {s.step + 1} DE {t.steps.length}</Text>}
            <Text weight="bold">{step.t}</Text>
            {!!step.h && (hint === s.step ? <Text tone="muted" size={13}>Dica: {step.h}</Text> : <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setHint(s.step)}><Text tone="amber" weight="bold" size={13} style={{ textDecorationLine: 'underline' }}>Ver dica</Text></Pressable>)}
          </>
        )}
      </View>
      <View style={{ borderRadius: radius.md, backgroundColor: '#e7ebf2', padding: 8, gap: 8 }}>
        {t.tools.length > 0 && (
          <View style={row}>
            {t.tools.filter((id) => SHEET_TOOLS[id]).map((id) => <Btn key={id} title={SHEET_TOOLS[id].icon} label={SHEET_TOOLS[id].label} on={(id === 'rng' && s.range) || (id === 'flt' && s.fon) || (id === 'frz' && !!s.frz)} disabled={id === 'undo' && !s.undo.length && s.draft === null} style={id === 'i' ? { fontStyle: 'italic' } : undefined} onPress={() => act({ do: 'tool', id })} />)}
          </View>
        )}
        <Panel t={t} s={s} act={act} />
        <View style={[row, { flexWrap: 'nowrap' }]}>
          <View style={{ minWidth: 48, borderRadius: 8, backgroundColor: '#fff', paddingHorizontal: 8, paddingVertical: 10 }}><RNText accessibilityLabel={`Célula selecionada: ${s.sel || 'nenhuma'}`} style={{ color: INK, fontWeight: '700', textAlign: 'center' }}>{s.sel || '–'}</RNText></View>
          <TextInput accessibilityLabel="Barra de fórmulas" value={barText(s)} editable={typing && !!s.sel} placeholder={typing ? (s.sel ? 'Digite aqui' : 'Toque numa célula') : ''} placeholderTextColor="#7a8296" autoCapitalize="none" autoCorrect={false} autoComplete="off" returnKeyType="done"
            onChangeText={(text) => act({ do: 'type', text })} onSubmitEditing={() => act({ do: 'commit' })} style={[input, { minWidth: 0 }]} />
          {typing && <Btn title="✓" label="Confirmar" solid disabled={s.draft === null} onPress={() => act({ do: 'commit' })} />}
        </View>
        {typing && t.chips.length > 0 && <View style={row}>{t.chips.map((c) => <Btn key={c} title={c} disabled={!s.sel} onPress={() => act({ do: 'chip', text: c })} />)}</View>}
        {filter && (
          <View style={row}>
            <RNText style={{ color: INK, fontWeight: '700' }}>Filtrar {filter.column}:</RNText>
            {filter.values.map((v) => <Btn key={v} title={v} on={s.flt?.[1] === v} onPress={() => act({ do: 'filter', value: v })} />)}
            <Btn title="Mostrar tudo" onPress={() => act({ do: 'filter', value: null })} />
          </View>
        )}
        {s.range && <RNText style={{ color: GREEN, fontWeight: '700' }}>Agora toque na última célula do intervalo.</RNText>}
        <Sheet view={simView(t, s)} heights={s.rh} freezeTop={s.frz === 'row' || s.frz === 'both'} on={{ cell: (ref) => act({ do: 'cell', ref }), column: (letter) => act({ do: 'column', letter }), row: (n) => act({ do: 'row', n }) }} />
        {s.chart && <ChartPanel key={s.chart.type} s={s} act={act} />}
      </View>
    </View>
  );
}

function Panel({ t, s, act }: { t: SheetTask; s: SheetSim; act: (a: SheetAction) => void }) {
  const [name, setName] = useState('');
  const [fmt, setFmt] = useState(t.formats[0]);
  if (!s.panel) return null;
  const page = printPreview(s);
  const save = () => act({ do: 'save', name, fmt });
  return (
    <View style={panel}>
      {s.panel === 'file' && (
        <>
          <View style={row}><Btn title="Novo" onPress={() => act({ do: 'new' })} />{t.files.map((f) => <Btn key={f} title={`Abrir ${f}`} onPress={() => act({ do: 'open', name: f })} />)}</View>
          <RNText style={{ color: INK, fontWeight: '700' }}>Salvar como</RNText>
          <View style={row}><TextInput accessibilityLabel="Nome do arquivo" value={name} onChangeText={setName} maxLength={80} autoCapitalize="none" autoCorrect={false} placeholder={s.file.name} placeholderTextColor="#7a8296" onSubmitEditing={save} style={input} /></View>
          <View style={row}>{t.formats.map((f) => <Btn key={f} title={`.${f}`} on={fmt === f} onPress={() => setFmt(f)} />)}<Btn title="Salvar" solid disabled={!name.trim()} onPress={save} /></View>
        </>
      )}
      {s.panel === 'freeze' && (
        <View style={row}>
          <Btn title="Primeira linha" onPress={() => act({ do: 'freeze', mode: 'row' })} />
          <Btn title="Primeira coluna" onPress={() => act({ do: 'freeze', mode: 'col' })} />
          <Btn title={`Acima e à esquerda de ${s.sel || 'uma célula'}`} disabled={!s.sel} onPress={() => act({ do: 'freeze', mode: 'cell' })} />
        </View>
      )}
      {s.panel === 'print' && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: s.print.or === 'retrato' ? 46 : 66, height: s.print.or === 'retrato' ? 66 : 46, borderWidth: 2, borderColor: '#8a93a6', borderRadius: 4, backgroundColor: '#f4f6fa' }} />
            <RNText accessibilityLiveRegion="polite" style={{ flex: 1, fontWeight: '700', color: page.pages === 1 ? GREEN : '#b3261e' }}>{page.text}</RNText>
          </View>
          <View style={row}>
            <Btn title="Retrato" on={s.print.or === 'retrato'} onPress={() => act({ do: 'orientation', value: 'retrato' })} />
            <Btn title="Paisagem" on={s.print.or === 'paisagem'} onPress={() => act({ do: 'orientation', value: 'paisagem' })} />
            <Btn title="Ajustar à página" on={s.print.fit} onPress={() => act({ do: 'fit' })} />
            <Btn title="Imprimir" solid onPress={() => act({ do: 'printNow' })} />
          </View>
        </>
      )}
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => act({ do: 'panel', id: null })}><RNText style={{ color: '#5b6377', fontWeight: '700', fontSize: 12, textDecorationLine: 'underline' }}>Fechar</RNText></Pressable>
    </View>
  );
}

function ChartPanel({ s, act }: { s: SheetSim; act: (a: SheetAction) => void }) {
  const [title, setTitle] = useState(s.chart?.title ?? '');
  const c = s.chart!;
  const apply = () => act({ do: 'chartTitle', text: title });
  return (
    <View style={panel}>
      <RNText style={{ color: INK, fontWeight: '700' }}>Título do gráfico</RNText>
      <View style={row}><TextInput accessibilityLabel="Título do gráfico" value={title} maxLength={80} onChangeText={setTitle} onSubmitEditing={apply} style={input} /><Btn title="Aplicar título" onPress={apply} /></View>
      <View style={row}>
        <Btn title="Rótulos de dados" on={!!c.lab} onPress={() => act({ do: 'chartLabels' })} />
        {c.type === 'col' && <Btn title="Legenda" on={!!c.leg} onPress={() => act({ do: 'chartLegend' })} />}
        {c.type === 'col' && <Btn title="Mudar a cor" onPress={() => act({ do: 'chartColor' })} />}
      </View>
    </View>
  );
}
