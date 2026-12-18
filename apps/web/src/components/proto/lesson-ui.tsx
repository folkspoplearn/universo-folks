'use client';

/**
 * Peças das telas de aula e prática do protótipo: .phead (X + .track + .narrbtn), .sdots, .pdots2, .nav2,
 * o cabeçalho de vitória (.winhero), os quadros de resultado (.kpis) e a jornada (streak()).
 */
import { useEffect, useState, type ReactNode } from 'react';
import type { AstroLook } from '@folks/shared';
import type { Narrator } from '@/lib/narrator';
import { Astro, Icon, cx, ic, Raw, vars } from './ui';

/** .phead: sair (X), barra de progresso verde e, quando há narração, o alto-falante âmbar. */
export function PHead({ onExit, progress, right }: { onExit: () => void; progress: number; right?: ReactNode }) {
  const v = Math.max(0, Math.min(100, progress));
  return (
    <div className="phead">
      <button className="x" onClick={onExit} aria-label="Sair"><Icon name="x" /></button>
      <div className="track" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${v}%` }} /></div>
      {right}
    </div>
  );
}

/** .narrbtn: alto-falante âmbar redondo (ouvir / parar a narração). */
export function NarrBtn({ narrator, text }: { narrator: Narrator; text: string }) {
  if (!narrator.mode || !text) return null;
  const on = narrator.speaking;
  return (
    <button className="narrbtn" onClick={() => (on ? narrator.stop() : narrator.say(text))} aria-label={on ? 'Parar a narração' : 'Ouvir a narração'}>
      <Raw html={ic('speaker').replace(/#fff/g, '#3b2300')} style={{ display: 'contents' }} />
    </button>
  );
}

/** .sdots: um pontinho por tela, o da atual comprido. */
export function SDots({ n, i }: { n: number; i: number }) {
  if (n < 2) return null;
  return <div className="sdots" aria-label={`Tela ${i + 1} de ${n}`}>{Array.from({ length: n }, (_, k) => <i key={k} className={cx(k === i && 'on')} />)}</div>;
}

/** .pdots2: as partes do texto já mostradas. */
export function PartDots({ n, i }: { n: number; i: number }) {
  if (n < 2) return null;
  return <div className="pdots2" aria-hidden>{Array.from({ length: n }, (_, k) => <i key={k} className={cx(k <= i && 'on')} />)}</div>;
}

/** .nav2: "Voltar" (vidro) à esquerda e o botão principal ocupando o resto. */
export function Nav2({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <div className="nav2">
      {onBack ? <button className="btn glass" onClick={onBack}>Voltar</button> : <span />}
      {children}
    </div>
  );
}

/** .winhero: astronauta comemorando, estrelinhas, título brilhante e o XP subindo. */
export function WinHero({ title, xp, look }: { title: string; xp?: number; look?: AstroLook | null }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const tg = xp ?? 0;
    if (!tg) return;
    const st = Math.max(1, Math.ceil(tg / 20));
    let v = 0;
    const iv = setInterval(() => { v = Math.min(tg, v + st); setN(v); if (v >= tg) clearInterval(iv); }, 40);
    return () => clearInterval(iv);
  }, [xp]);
  return (
    <div className="winhero">
      <div className="wflash" />
      <div className="wstars">
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={vars({ '--a': `${i * 26}deg`, '--d': `${(i % 4) * 0.08}s`, '--c': ['#ffb020', '#6fe0ff', '#ff5fa2', '#45d483'][i % 4] })} />)}
      </div>
      <div className="wastro"><Astro mood="celebrate" look={look} /></div>
      <h1 className="wtitle">{title}</h1>
      {!!xp && <span className="wxp" aria-live="polite">+{n} XP</span>}
    </div>
  );
}

/** .kpis: XP, precisão e jornada. */
export function Kpis({ xp, accuracy, streak }: { xp?: number; accuracy: number; streak?: number }) {
  return (
    <div className="kpis">
      {xp != null && <div className="card kpi"><span>XP</span><b style={{ color: 'var(--gold)' }}><Icon name="xp" />{xp}</b></div>}
      <div className="card kpi"><span>Precisão</span><b style={{ color: 'var(--green)' }}>{accuracy}%</b></div>
      {streak != null && <div className="card kpi"><span>Jornada</span><b style={{ color: '#ff9a3d' }}><Icon name="fire" />{streak}</b></div>}
    </div>
  );
}

const DL = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
/** streak(): o foguete, o número de dias e a semana com os dias estudados. */
export function StreakView({ streak, days }: { streak: number; days: { date: string; xp: number }[] }) {
  const n = Math.max(1, streak);
  const [shown, setShown] = useState(Math.max(0, n - 1));
  const [pop, setPop] = useState(false);
  useEffect(() => { const t = setTimeout(() => { setShown(n); setPop(true); }, 700); return () => clearTimeout(t); }, [n]);
  const studied = new Set(days.filter((d) => d.xp > 0).map((d) => d.date.slice(0, 10)));
  const today = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() - (6 - i) * 864e5);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { l: DL[d.getDay()], on: studied.has(key) || i === 6, today: i === 6 };
  });
  return (
    <div className="center streakv">
      <div className="stflame"><Icon name="fire" /></div>
      <div className="stnum"><b id="stn" className={cx(pop && 'pop')}>{shown}</b><span>{n === 1 ? 'dia de jornada!' : 'dias de jornada!'}</span></div>
      <div className="stweek">{week.map((d, k) => <div key={k} className={cx(d.on && 'on', d.today && 'today')}><i>{d.on ? '✓' : ''}</i><small>{d.l}</small></div>)}</div>
      <p className="sub">{n === 1 ? 'Primeiro dia! Volte amanhã para a jornada crescer.' : `Você estudou ${n} dias seguidos. Volte amanhã para não perder a sequência.`}</p>
    </div>
  );
}
