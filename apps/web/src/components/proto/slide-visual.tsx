'use client';

import { Fragment, useMemo } from 'react';
import { slideVisual, type Run } from '@folks/shared';
import { Raw, cleanSvg } from './ui';

/** Trechos com destaque do protótipo: <b> ouro, <span> ciano, <small> menor. */
function Runs({ runs }: { runs: Run[] }) {
  return <>{runs.map((r, k) => (r.b ? <b key={k}>{r.t}</b> : r.cyan ? <span key={k}>{r.t}</span> : r.small ? <small key={k}>{r.t}</small> : <Fragment key={k}>{r.t}</Fragment>))}</>;
}

/** Visual da tela da aula: figura (svg.vis), legenda (.vcap), fichas (.vchips) e fórmula (.keq). */
export function SlideVisual({ html }: { html?: string | null }) {
  const blocks = useMemo(() => slideVisual(html), [html]);
  if (!blocks.length) return null;
  return (
    <>
      {blocks.map((b, k) => {
        if (b.kind === 'svg') return <Raw key={k} as="div" html={cleanSvg(b.svg).replace('<svg ', '<svg class="vis" ')} style={b.maxWidth ? { maxWidth: b.maxWidth, margin: '0 auto', width: '100%' } : undefined} />;
        if (b.kind === 'cap') return <p key={k} className="vcap"><Runs runs={b.runs} /></p>;
        if (b.kind === 'chips') return <div key={k} className="vchips">{b.chips.map((c, j) => <span key={j}><Runs runs={c} /></span>)}</div>;
        if (b.kind === 'keq') return <div key={k} className={b.small ? 'keq sm' : 'keq'}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Runs runs={l} /></Fragment>)}</div>;
        return <p key={k} className="vcap">{b.text}</p>;
      })}
    </>
  );
}
