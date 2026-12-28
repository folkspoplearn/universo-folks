'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LESSON_MEDIA_CSS, nextScene, pickScene, rewindScene, sceneShown, settleLiveSim, simFrameOf, simPicture, slideLiveSim, startLiveSim, startScene,
  type LiveSimActivity, type SceneActivity, type SimMedia,
} from '@folks/shared';
import { useSession } from '@/lib/session';
import { sfx } from '@/lib/sound';
import { Note, option, type P } from './activity-ui';
import { Button, ErrorBox, Loading, cx } from './ui';

const WEEK = 7 * 24 * 3600_000;

/** Figura animada da aula. Vem só da nossa API, e o build recusa figura com código (ADR 0021). */
function Picture({ html, label }: { html: string; label?: string }) {
  return (
    <>
      <style href="lesson-media" precedence="default">{LESSON_MEDIA_CSS}</style>
      <div className="lm" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}

/** `CENA`: a pessoa decide e a cena mostra a consequência. Errou: volta no tempo e tenta outra. */
export function Scene({ a, onEnd }: P<SceneActivity>) {
  const { api } = useSession();
  const media = useQuery({ queryKey: ['lesson-media', 'scenes', a.scenes.join()], queryFn: () => api.lessonMedia.scenes(a.scenes), staleTime: WEEK });
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences(), staleTime: 5 * 60_000 });
  const [s, setS] = useState(startScene);
  if (media.isPending) return <Loading />;
  if (media.isError) return <ErrorBox error={media.error} onRetry={() => void media.refetch()} />;
  const round = a.rounds[s.r];
  const chosen = s.picked === null ? null : round.options[s.picked];
  const picture = media.data[sceneShown(a, s)];
  const last = s.r === a.rounds.length - 1;
  function pick(k: number) {
    const n = pickScene(a, s, k);
    setS(n);
    if (prefs.data?.soundEffects !== false) sfx(round.options[k].ok);
    if (n.done && !s.done) onEnd(true);
  }
  return (
    <div className="flex flex-col gap-3">
      {picture && <div className="mx-auto w-full max-w-[min(100%,52vh)] overflow-hidden rounded-[18px]"><Picture html={picture} label={chosen ? chosen.why : round.ask} /></div>}
      {chosen ? (
        <>
          <Note tone={chosen.ok ? 'g' : 'b'} title={chosen.ok ? 'Funcionou!' : 'Não deu certo'}>{chosen.why}</Note>
          {!chosen.ok && <Button onClick={() => setS(rewindScene(a, s))}>Voltar no tempo e tentar de novo</Button>}
          {chosen.ok && !last && <Button onClick={() => setS(nextScene(a, s))}>Próxima decisão</Button>}
        </>
      ) : (
        <>
          {round.speech && <div className="rounded-2xl bg-white px-4 py-3 font-bold text-[#22204a]">{a.who && <b className="mb-0.5 block text-xs text-[#7a4bd0]">{a.who}</b>}{round.speech}</div>}
          <p className="text-lg font-extrabold">{a.rounds.length > 1 && <small className="block text-xs text-amber">Decisão {s.r + 1} de {a.rounds.length}</small>}{round.ask}</p>
          <div className="grid gap-2">
            {round.options.map((o, k) => <button key={`${s.r}-${k}`} onClick={() => pick(k)} className={cx(option, 'border-line bg-bg-2 text-left hover:border-amber/50', s.tried.includes(k) && 'opacity-50')}>{o.text}</button>)}
          </div>
        </>
      )}
    </div>
  );
}

/** `SIM`: mexe nos controles e vê o resultado mudar. Os resultados já vêm prontos do conteúdo. */
export function LiveSim({ a, onEnd }: P<LiveSimActivity>) {
  const { api } = useSession();
  const media = useQuery({ queryKey: ['lesson-media', 'sim', a.sim], queryFn: () => api.lessonMedia.simulator(a.sim), staleTime: WEEK, gcTime: 60_000 });
  if (media.isPending) return <Loading />;
  if (media.isError) return <ErrorBox error={media.error} onRetry={() => void media.refetch()} />;
  return <Controls m={media.data} moves={a.moves} onEnd={onEnd} />;
}

function Controls({ m, moves, onEnd }: { m: SimMedia; moves: number; onEnd: (ok: boolean) => void }) {
  const [s, setS] = useState(() => startLiveSim(m));
  const f = simFrameOf(m, s);
  const picture = useMemo(() => simPicture(f), [f]);
  function settle() {
    const e = settleLiveSim(s);
    setS(e);
    if (e.moves >= moves && s.moves < moves) onEnd(true);
  }
  return (
    <div className="flex flex-col gap-3">
      {m.note && <p className="text-[13px] font-bold text-[#ffd23d]">{m.note}</p>}
      {m.controls.map((c, k) => <Slider key={c.key} label={c.label} labels={c.labels} at={s.at[k]} onSlide={(to) => setS((p) => slideLiveSim(m, p, k, to))} onRelease={settle} />)}
      {f.big && (
        <div aria-live="polite" className="flex flex-col items-center rounded-2xl bg-white/5 p-2 text-center">
          <small className="text-xs font-extrabold uppercase tracking-wide text-muted">{f.big.label}</small>
          <b className={cx('text-3xl', { ok: 'text-green', warn: 'text-amber', bad: 'text-red' }[f.big.tone])}>{f.big.value}</b>
        </div>
      )}
      {picture && <div className="mx-auto w-full max-w-lg"><Picture html={picture} label={f.big ? `${f.big.label}: ${f.big.value}` : f.msg} /></div>}
      {f.msg && <p className="text-center text-sm">{f.msg}</p>}
      <p className="text-center text-sm text-muted">{Math.min(s.moves, moves)} de {moves} ajustes</p>
    </div>
  );
}

function Slider({ label, labels, at, onSlide, onRelease }: { label: string; labels: string[]; at: number; onSlide: (to: number) => void; onRelease: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const release = useRef(onRelease);
  useEffect(() => { release.current = onRelease; });
  // o onChange do React dispara enquanto arrasta; o "change" do navegador, só ao soltar
  useEffect(() => {
    const el = input.current;
    const done = () => release.current();
    el?.addEventListener('change', done);
    return () => el?.removeEventListener('change', done);
  }, []);
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="flex items-baseline justify-between gap-2"><span>{label}</span><b className="text-right text-[15px]">{labels[at]}</b></span>
      <input ref={input} type="range" min={0} max={labels.length - 1} step={1} value={at} aria-valuetext={labels[at]} onChange={(e) => onSlide(Number(e.target.value))} className="h-7 w-full accent-green" />
    </label>
  );
}
