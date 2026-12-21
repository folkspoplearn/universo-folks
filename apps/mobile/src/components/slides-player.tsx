import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { activityOf, checkActivityOf, errorMessage, openingSpeech, screenSpeech, soundOf, speakable, withoutMarks, type AstroLook, type Narration, type Slide } from '@folks/shared';
import { useSession } from '@/lib/session';
import { useSound } from '@/lib/sound';
import { useExplanation, useNarrator } from '@/lib/narrator';
import { SoundButton } from './sound/sound-button';
import { Text, useScrollTop } from './ui';
import { ActivityPlayer, QuickCheck, SkipLink } from './activity';
import { Guide } from './space/guide';
import { Btn, Eyebrow, GlassCard, P } from './proto';
import { ListenFirst, Nav2, NarrBtn, PHead, PartDots, SDots } from './lesson-ui';
import { SlideVisual } from './slide-visual';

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
  const sound = useSound();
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
  useScrollTop(`${i}-${inCheck}`);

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
    sound.stop();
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
    <View style={{ gap: 20 }}>
      <PHead onExit={() => { narrator.stop(); sound.stop(); onExit(); }} progress={((i + 1) / slides.length) * 100} right={<NarrBtn narrator={narrator} text={speechOf(true)} />} />
      <Guide look={look} mood={sound.playing ? 'wave' : 'idle'} text={line} />
      <GlassCard style={{ padding: 20, gap: 14 }}>
        <Eyebrow color={unitColor ?? '#7fd8ff'}>{`Aula · ${unitTitle ?? ''}`.replace(/ · $/, '')}</Eyebrow>
        {!!s.heading && <Text weight="black" size={24} style={{ letterSpacing: -0.2, lineHeight: 28 }} accessibilityRole="header">{withoutMarks(s.heading)}</Text>}
        {inCheck && check ? (
          <QuickCheck key={`c${i}`} check={check} onEnd={(ok) => { if (ok) setDid((d) => ({ ...d, check: true })); }} />
        ) : (
          <>
            {!!parts[pi] && <Text key={`${i}-${pi}`} size={16} style={{ color: '#cfcdf0', lineHeight: 25, minHeight: 42 }}>{withoutMarks(parts[pi])}</Text>}
            <PartDots n={parts.length} i={pi} />
            {!moreText && <SlideVisual html={s.visualHtml} />}
            {waiting && <ListenFirst onSkip={skip} />}
            {activity && (!moreText || reading) && (
              <View style={{ marginTop: 12, gap: 10, opacity: held ? 0.45 : 1 }} pointerEvents={held ? 'none' : 'auto'} accessibilityElementsHidden={held} importantForAccessibility={held ? 'no-hide-descendants' : 'auto'}>
                <ActivityPlayer key={i} activity={activity} narrator={narrator} onEnd={(ok) => { if (ok) setDid((d) => ({ ...d, activity: true })); }} />
              </View>
            )}
            {!moreText && s.widget && !activity && (
              <View style={{ borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: P.line, padding: 12 }}>
                <Text size={13} style={{ color: P.muted }}>Atividade interativa desta tela ({s.widget.type}) chega em breve.</Text>
              </View>
            )}
            {!moreText && demos.length > 0 && (
              <View style={{ gap: 8 }}>
                {demos.map((d, k) => (
                  <SoundButton key={`${i}-${k}`} label={d.label} caption={d.caption} playing={sound.playing === `${i}-${k}`}
                    onPress={() => (sound.playing === `${i}-${k}` ? sound.stop() : void sound.play(`${i}-${k}`, d.spec!))} />
                ))}
              </View>
            )}
          </>
        )}
      </GlassCard>
      <SDots n={slides.length} i={i} />
      {err && <Text weight="bold" style={{ color: P.red }}>{err}</Text>}
      <Nav2 onBack={canBack ? back : undefined}>
        <Btn title={label} kind={green ? 'green' : 'amber'} onPress={() => { narrator.stop(); action(); }} loading={busy} disabled={!enabled} />
      </Nav2>
      {!inCheck && !moreText && activity && !did.activity && <SkipLink title="Pular atividade" onPress={() => setDid((d) => ({ ...d, activity: true }))} />}
      {inCheck && !did.check && <SkipLink title="Pular pergunta" onPress={() => setDid((d) => ({ ...d, check: true }))} />}
    </View>
  );
}
