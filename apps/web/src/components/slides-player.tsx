'use client';

import { useEffect, useMemo, useState } from 'react';
import { activityOf, checkActivityOf, errorMessage, openingSpeech, screenSpeech, soundOf, speakable, withoutMarks, type AstroLook, type Narration, type Slide } from '@folks/shared';
import { useSession } from '@/lib/session';
import { NarratorContext, useExplanation, useNarrator } from '@/lib/narrator';
import { playSound, stopSound } from '@/lib/sound';
import { ActivityPlayer, QuickCheck } from './activity';
import { Guide, cx, ic, Raw } from './proto/ui';
import { NarrBtn, Nav2, PHead, PartDots, SDots } from './proto/lesson-ui';
import { SlideVisual } from './proto/slide-visual';

const TIPS = ['Faz sentido?', 'Esse atalho ajuda muito.', 'Guarda esse truque.'];

/**
 * Aula em telas (aula() do protótipo): topo com X, progresso e narração; o astronauta com a fala do
 * momento; o cartão da tela com o texto em partes, o visual, a atividade e o "Confere rapidinho";
 * os pontos das telas e os botões Voltar / Continuar (Concluir aula na última).
 */
export function SlidesPlayer({ lessonId, slides, onCompleted, onExit, look, narration, unitTitle, unitColor, seen }: {
  lessonId: string; slides: Slide[]; onCompleted: (r: unknown) => void; onExit: () => void; look?: AstroLook | null; narration?: Narration | null; unitTitle?: string; unitColor?: string; /** aula já concluída antes: a atividade não espera a explicação */ seen?: boolean;
}) {
  const { api } = useSession();
  const [i, setI] = useState(0);
  const [part, setPart] = useState(0);
  const [inCheck, setInCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const s = slides[i];
  const demos = (s.audioDemos ?? []).map((d) => ({ ...d, spec: soundOf(d) })).filter((d) => d.spec);
  const hasSound = slides.some((x) => x.audioDemos?.length);
  const parts = s.textParts?.length ? s.textParts : [s.text].filter(Boolean);
  const pi = Math.min(part, Math.max(0, parts.length - 1));
  const moreText = pi < parts.length - 1;
  const lastSlide = i >= slides.length - 1;
  const activity = useMemo(() => activityOf(s.widget), [s.widget]);
  const check = useMemo(() => checkActivityOf(s.check), [s.check]);
  const [did, setDid] = useState({ activity: false, check: false });
  const widgetDone = !activity || did.activity;
  useEffect(() => { window.scrollTo(0, 0); }, [i, inCheck]);
  useEffect(() => () => stopSound(), []);

  const narrator = useNarrator(narration);
  // Escola: a explicação é falada antes da pergunta, e a atividade espera a fala (e o texto todo) para liberar
  const question = !moreText && !did.activity ? openingSpeech(activity) : '';
  const speechOf = (repeat: boolean) => (inCheck ? speakable(check?.prompt) : screenSpeech({ heading: s.heading, say: s.say, parts, part: pi, question, repeat }));
  const pending = !!activity && !did.activity && !inCheck && !seen;
  const { waiting, skip } = useExplanation(narrator, `${i}-${pi}-${inCheck}`, speechOf(false), pending && !moreText);
  const reading = pending && moreText && narrator.mode === 'auto';
  const held = waiting || reading;

  // fala do astronauta (a mesma lógica do protótipo)
  const line = waiting ? 'Primeiro, escute a explicação.' : inCheck
    ? (did.check ? (lastSlide ? 'Pronto pra praticar?' : 'Boa! Pode continuar.') : 'Agora me diz uma coisa…')
    : activity
      ? (widgetDone && !moreText ? (check ? 'Boa! Continue.' : lastSlide ? 'Pronto pra praticar?' : 'Boa! Pode continuar.') : 'Bora, toque aí!')
      : hasSound
        ? (i === 0 && pi === 0 ? 'Fones ajudam! Toque nos exemplos pra ouvir.' : lastSlide && !moreText ? 'Pronto pra praticar?' : 'Ouça quantas vezes quiser.')
        : i === 0 && pi === 0 ? 'Bora entender isso rapidinho.' : lastSlide && !moreText ? 'Pronto pra praticar?' : TIPS[(i + pi) % 3];

  // botão principal
  const finish = lastSlide;
  let label = 'Continuar';
  let enabled = true;
  let action: () => void;
  if (inCheck) { label = finish ? 'Concluir aula' : 'Continuar'; enabled = did.check; action = advance; }
  else if (moreText) action = () => setPart(pi + 1);
  else if (check && !did.check) { enabled = widgetDone; action = () => setInCheck(true); }
  else { label = finish ? 'Concluir aula' : 'Continuar'; enabled = widgetDone; action = advance; }
  const green = label === 'Concluir aula';

  async function advance() {
    stopSound();
    setPlaying(null);
    if (!lastSlide) { setI(i + 1); setPart(0); setInCheck(false); setDid({ activity: false, check: false }); return; }
    setBusy(true);
    setErr(null);
    try { onCompleted(await api.learning.completeLesson(lessonId)); }
    catch (e) { setErr(errorMessage(e)); setBusy(false); }
  }
  function back() {
    narrator.stop();
    if (inCheck) return setInCheck(false);
    if (pi > 0) return setPart(pi - 1);
    if (i > 0) { const p = slides[i - 1]; setI(i - 1); setPart(Math.max(0, (p.textParts?.length ?? 1) - 1)); setInCheck(false); setDid({ activity: true, check: true }); }
  }
  const canBack = i > 0 || pi > 0 || inCheck;

  return (
    <>
      <PHead onExit={() => { narrator.stop(); stopSound(); onExit(); }} progress={((i + 1) / slides.length) * 100} right={<NarrBtn narrator={narrator} text={speechOf(true)} />} />
      <Guide look={look} mood={playing ? 'wave' : 'idle'}>{line}</Guide>
      <div className="card slide">
        <span className="eyebrow" style={{ color: unitColor ?? '#7fd8ff' }}>{`Aula · ${unitTitle ?? ''}`.replace(/ · $/, '')}</span>
        {!!s.heading && <h2>{withoutMarks(s.heading)}</h2>}
        {inCheck && check ? (
          <QuickCheck key={`c${i}`} check={check} onEnd={(ok) => { if (ok) setDid((d) => ({ ...d, check: true })); }} />
        ) : (
          <>
            {!!parts[pi] && <p className="ptxt" key={`${i}-${pi}`}>{withoutMarks(parts[pi])}</p>}
            <PartDots n={parts.length} i={pi} />
            {!moreText && <SlideVisual html={s.visualHtml} />}
            {waiting && <button type="button" className="ouvchip" onClick={skip}><Raw as="i" html={ic('speaker')} /><span>Ouça a explicação</span><b>Pular</b></button>}
            {activity && (!moreText || reading) && (
              <div className={cx('vw', held && 'ouvindo')} inert={held}>
                <NarratorContext value={narrator}><ActivityPlayer key={i} activity={activity} onEnd={(ok) => { if (ok) setDid((d) => ({ ...d, activity: true })); }} /></NarratorContext>
              </div>
            )}
            {!moreText && s.widget && !activity && <div className="vwwhy no" style={{ background: 'rgba(255,255,255,.05)', color: 'var(--muted)' }}>Atividade interativa desta tela ({s.widget.type}) chega em breve.</div>}
            {!moreText && demos.length > 0 && (
              <div className="demos">
                {demos.map((d, k) => {
                  const key = `${i}-${k}`;
                  const on = playing === key;
                  return (
                    <button key={key} className={cx('demo', on && 'on')} aria-pressed={on} onClick={() => { if (on) { stopSound(); setPlaying(null); } else { setPlaying(key); playSound(d.spec!, () => setPlaying((p) => (p === key ? null : p))); } }}>
                      <i><Raw html={ic('speaker')} style={{ display: 'contents' }} /></i>
                      <span>{d.label}{d.caption ? <small>{d.caption}</small> : null}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      <SDots n={slides.length} i={i} />
      {err && <p role="alert" style={{ color: 'var(--red)', fontWeight: 700 }}>{err}</p>}
      <Nav2 onBack={canBack ? back : undefined}>
        <button className={cx('btn', green && 'green')} onClick={() => { narrator.stop(); action(); }} disabled={!enabled || busy}>{busy ? 'Salvando…' : label}</button>
      </Nav2>
      {!inCheck && !moreText && activity && !did.activity && <SkipLink onClick={() => setDid((d) => ({ ...d, activity: true }))}>Pular atividade</SkipLink>}
      {inCheck && !did.check && <SkipLink onClick={() => setDid((d) => ({ ...d, check: true }))}>Pular pergunta</SkipLink>}
    </>
  );
}

export function SkipLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button className="skip" onClick={onClick} style={{ alignSelf: 'center', color: 'var(--dim)', fontWeight: 700, fontSize: 14, textDecoration: 'underline' }}>{children}</button>;
}
