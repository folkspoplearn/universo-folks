'use client';

import { useState } from 'react';
import { SHEET_TOOLS, barText, filterValues, printPreview, sheetAct, sheetFinished, simView, startSheet, type SheetAction, type SheetSim, type SheetTask } from '@folks/shared';
import { cx } from './ui';
import { Bubble, Sheet } from './scene';

const btn = 'rounded-lg border border-[#c5cbd8] bg-white px-2.5 py-1.5 text-sm font-bold text-[#1b1f2a] hover:bg-[#eef2f8] disabled:opacity-40';

/** Planilha interativa: a regra toda está em packages/shared/src/sheet-sim.ts. */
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
    <div>
      {t.who && <div className="mb-4"><Bubble who={t.who.cast} label={t.who.label} small mood={done ? 'happy' : undefined}>{done ? (t.who.thanks ?? t.who.ask) : t.who.ask}</Bubble></div>}
      <div role="status" className={cx('mb-3 rounded-2xl px-4 py-3', done ? 'bg-green/15' : 'bg-amber/10')}>
        {done ? <><b className="text-green">Planilha pronta!</b>{t.fb && <p className="text-sm">{t.fb}</p>}</> : (
          <>
            {t.steps.length > 1 && <div className="text-xs font-extrabold uppercase text-amber">Passo {s.step + 1} de {t.steps.length}</div>}
            <p className="font-bold">{step.t}</p>
            {step.h && (hint === s.step ? <p className="mt-1 text-sm text-muted">Dica: {step.h}</p> : <button className="mt-1 text-sm font-bold text-amber underline" onClick={() => setHint(s.step)}>Ver dica</button>)}
          </>
        )}
      </div>
      <div className="rounded-2xl bg-[#e7ebf2] p-2">
        {t.tools.length > 0 && (
          <div role="toolbar" aria-label="Ferramentas da planilha" className="mb-2 flex flex-wrap gap-1.5">
            {t.tools.filter((id) => SHEET_TOOLS[id]).map((id) => (
              <button key={id} className={cx(btn, ((id === 'rng' && s.range) || (id === 'flt' && s.fon) || (id === 'frz' && s.frz)) && 'border-[#107c41]! bg-[#c9f2dc]!', id === 'b' && 'font-black', id === 'i' && 'italic')}
                aria-label={SHEET_TOOLS[id].label} title={SHEET_TOOLS[id].label} disabled={id === 'undo' && !s.undo.length && s.draft === null}
                onMouseDown={(e) => e.preventDefault()} onClick={() => act({ do: 'tool', id })}>{SHEET_TOOLS[id].icon}</button>
            ))}
          </div>
        )}
        <Panel t={t} s={s} act={act} />
        <form className="mb-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); act({ do: 'commit' }); }}>
          <span className="min-w-14 rounded-lg bg-white px-2 py-2 text-center font-mono text-sm font-bold text-[#1b1f2a]" aria-label="Célula selecionada">{s.sel || '–'}</span>
          <input aria-label="Barra de fórmulas" value={barText(s)} readOnly={!typing || !s.sel} placeholder={typing ? (s.sel ? 'Digite aqui' : 'Toque numa célula') : ''} autoComplete="off" autoCapitalize="off" spellCheck={false}
            onChange={(e) => act({ do: 'type', text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Escape') act({ do: 'cancel' }); }}
            className="min-w-0 flex-1 rounded-lg border border-[#c5cbd8] bg-white px-3 py-2 font-mono text-base text-[#1b1f2a] outline-none focus:border-[#107c41]" />
          {typing && <button type="submit" aria-label="Confirmar" disabled={s.draft === null} className={cx(btn, 'border-[#107c41]! bg-[#107c41]! text-white!')}>✓</button>}
        </form>
        {typing && t.chips.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">{t.chips.map((c) => <button key={c} className={cx(btn, 'font-mono')} disabled={!s.sel} onMouseDown={(e) => e.preventDefault()} onClick={() => act({ do: 'chip', text: c })}>{c}</button>)}</div>
        )}
        {filter && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-sm text-[#1b1f2a]"><b>Filtrar {filter.column}:</b>
            {filter.values.map((v) => <button key={v} aria-pressed={s.flt?.[1] === v} className={cx(btn, s.flt?.[1] === v && 'border-[#107c41]! bg-[#c9f2dc]!')} onClick={() => act({ do: 'filter', value: v })}>{v}</button>)}
            <button className={btn} onClick={() => act({ do: 'filter', value: null })}>Mostrar tudo</button>
          </div>
        )}
        {s.range && <p className="mb-2 text-sm font-bold text-[#107c41]">Agora toque na última célula do intervalo.</p>}
        <Sheet view={simView(t, s)} heights={s.rh} freeze={s.frz} on={{ cell: (ref) => act({ do: 'cell', ref }), column: (letter) => act({ do: 'column', letter }), row: (n) => act({ do: 'row', n }) }} />
        {s.chart && <ChartPanel key={s.chart.type} s={s} act={act} />}
      </div>
    </div>
  );
}

function Panel({ t, s, act }: { t: SheetTask; s: SheetSim; act: (a: SheetAction) => void }) {
  const [name, setName] = useState('');
  const [fmt, setFmt] = useState(t.formats[0]);
  if (!s.panel) return null;
  const page = printPreview(s);
  return (
    <div className="mb-2 flex flex-col gap-3 rounded-xl border border-[#c5cbd8] bg-white p-3 text-sm text-[#1b1f2a]">
      {s.panel === 'file' && (
        <>
          <div className="flex flex-wrap gap-2"><button className={btn} onClick={() => act({ do: 'new' })}>Novo</button>{t.files.map((f) => <button key={f} className={btn} onClick={() => act({ do: 'open', name: f })}>Abrir {f}</button>)}</div>
          <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); act({ do: 'save', name, fmt }); }}>
            <label className="flex min-w-48 flex-1 items-center gap-2"><b>Salvar como</b><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="min-w-0 flex-1 rounded-lg border border-[#c5cbd8] px-2 py-1.5" placeholder={s.file.name} /></label>
            {t.formats.map((f) => <label key={f} className="flex items-center gap-1 font-bold"><input type="radio" name="formato" checked={fmt === f} onChange={() => setFmt(f)} />.{f}</label>)}
            <button type="submit" disabled={!name.trim()} className={cx(btn, 'border-[#107c41]! bg-[#107c41]! text-white!')}>Salvar</button>
          </form>
        </>
      )}
      {s.panel === 'freeze' && (
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => act({ do: 'freeze', mode: 'row' })}>Primeira linha</button>
          <button className={btn} onClick={() => act({ do: 'freeze', mode: 'col' })}>Primeira coluna</button>
          <button className={btn} disabled={!s.sel} onClick={() => act({ do: 'freeze', mode: 'cell' })}>Acima e à esquerda de {s.sel || 'uma célula'}</button>
        </div>
      )}
      {s.panel === 'print' && (
        <>
          <div className="flex items-center gap-4">
            <div aria-hidden className={cx('shrink-0 rounded border-2 border-[#8a93a6] bg-[#f4f6fa]', s.print.or === 'retrato' ? 'h-20 w-14' : 'h-14 w-20')} />
            <p role="status" className={cx('font-bold', page.pages === 1 ? 'text-[#107c41]' : 'text-[#b3261e]')}>{page.text}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['retrato', 'paisagem'] as const).map((o) => <button key={o} aria-pressed={s.print.or === o} className={cx(btn, s.print.or === o && 'border-[#107c41]! bg-[#c9f2dc]!')} onClick={() => act({ do: 'orientation', value: o })}>{o === 'retrato' ? 'Retrato' : 'Paisagem'}</button>)}
            <button aria-pressed={s.print.fit} className={cx(btn, s.print.fit && 'border-[#107c41]! bg-[#c9f2dc]!')} onClick={() => act({ do: 'fit' })}>Ajustar à página</button>
            <button className={cx(btn, 'border-[#107c41]! bg-[#107c41]! text-white!')} onClick={() => act({ do: 'printNow' })}>Imprimir</button>
          </div>
        </>
      )}
      <button className="self-start text-xs font-bold text-[#5b6377] underline" onClick={() => act({ do: 'panel', id: null })}>Fechar</button>
    </div>
  );
}

function ChartPanel({ s, act }: { s: SheetSim; act: (a: SheetAction) => void }) {
  const [title, setTitle] = useState(s.chart?.title ?? '');
  const c = s.chart!;
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-xl border border-[#c5cbd8] bg-white p-3 text-sm text-[#1b1f2a]">
      <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); act({ do: 'chartTitle', text: title }); }}>
        <label className="flex min-w-48 flex-1 items-center gap-2"><b>Título do gráfico</b><input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#c5cbd8] px-2 py-1.5" /></label>
        <button type="submit" className={btn}>Aplicar título</button>
      </form>
      <div className="flex flex-wrap gap-2">
        <button className={cx(btn, c.lab && 'border-[#107c41]! bg-[#c9f2dc]!')} aria-pressed={!!c.lab} onClick={() => act({ do: 'chartLabels' })}>Rótulos de dados</button>
        {c.type === 'col' && <button className={cx(btn, c.leg && 'border-[#107c41]! bg-[#c9f2dc]!')} aria-pressed={!!c.leg} onClick={() => act({ do: 'chartLegend' })}>Legenda</button>}
        {c.type === 'col' && <button className={btn} onClick={() => act({ do: 'chartColor' })}>Mudar a cor</button>}
      </div>
    </div>
  );
}
