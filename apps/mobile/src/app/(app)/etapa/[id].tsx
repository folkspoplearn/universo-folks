import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { checkActivityOf, type CatalogHome, type VideoProgressResult } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { QuickCheck } from '@/components/activity';
import { PracticePlayer } from '@/components/practice-player';
import { SlidesPlayer } from '@/components/slides-player';
import { VideoPlayer } from '@/components/video-player';
import { GeneratedPractice } from '@/components/sound/generated-practice';
import { Guide } from '@/components/space/guide';
import { Btn, Eyebrow, GlassCard, P, Tint, themeCols } from '@/components/proto';
import { EndScreen, Flash, PHead, StreakView, WinHero } from '@/components/lesson-ui';

type Stage = 'play' | 'win' | 'streak';

/** Uma etapa da trilha em tela cheia, na cor do planeta: aula em telas, vídeo ou prática. */
export default function Etapa() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useSession();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['lesson', id], queryFn: () => api.learning.lesson(id), staleTime: 0 });
  const [done, setDone] = useState<VideoProgressResult | null>(null);
  const [stage, setStage] = useState<Stage>('play');
  const l = q.data;
  // figurino do astronauta, cor do planeta e da unidade vêm da trilha (já em cache quando se abre a etapa)
  const trail = useQuery({ queryKey: ['trail', l?.courseId], queryFn: () => api.learning.trail(l!.courseId), enabled: !!l?.courseId });
  const t = trail.data;
  const look = t?.planet.visual?.look;
  const cols = themeCols(t?.planet);
  const unit = t?.units.find((u) => u.lessons.some((x) => x.id === id));
  const unitColor = unit?.themeColor ?? cols[0];
  const check = useMemo(() => checkActivityOf(l?.check), [l?.check]);
  // a jornada aparece depois da primeira etapa do dia (como no protótipo)
  const firstToday = useRef((qc.getQueryData<CatalogHome>(['catalog', 'home'])?.progress.todayXp ?? 1) === 0);
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home(), enabled: stage === 'streak' });

  async function refresh() {
    if (l) await qc.invalidateQueries({ queryKey: ['trail', l.courseId] });
    await qc.invalidateQueries({ queryKey: ['catalog', 'home'] });
  }
  async function completed(r: unknown) {
    await refresh();
    setDone((r ?? { completed: true }) as VideoProgressResult);
    setStage('win');
  }
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));
  function afterWin(next?: string | null) {
    if (firstToday.current) { firstToday.current = false; setStage('streak'); return; }
    if (next) router.replace(`/etapa/${next}`);
    else exit();
  }
  const nextId = done?.next?.lessonId ?? null;

  return (
    <Screen wrap refresh={false} background={<>{t && <Tint th={cols[0]} th2={cols[3]} />}{stage !== 'play' && <Flash />}</>}>
      {q.isLoading ? <Loading /> : q.error ? <><PHead onExit={exit} progress={0} /><ErrorBox error={q.error} onRetry={() => q.refetch()} /></> : l && (
        stage === 'streak' ? (
          <EndScreen actions={<Btn kind="green" title="Continuar" onPress={() => (nextId ? router.replace(`/etapa/${nextId}`) : exit())} />}>
            <StreakView streak={home.data?.progress.streakDays ?? 1} days={home.data?.progress.last7Days ?? []} />
          </EndScreen>
        ) : stage === 'win' && done ? (
          <EndScreen actions={<Btn kind="green" title="Continuar" onPress={() => afterWin(nextId)} />}>
            <WinHero title={l.type === 'VIDEO' ? 'Vídeo concluído!' : 'Aula concluída!'} xp={done.alreadyCompleted ? 0 : done.gamification?.xpEarned ?? 0} look={look} />
            <Text style={{ color: P.muted, textAlign: 'center' }}>{nextId ? 'Agora é praticar para fixar.' : 'Você chegou ao fim desta parte da trilha.'}</Text>
            {l.type === 'VIDEO' && check && <GlassCard style={{ padding: 16, alignSelf: 'stretch' }}><QuickCheck check={check} onEnd={() => undefined} /></GlassCard>}
          </EndScreen>
        ) : l.type === 'LESSON' && l.content?.slides?.length ? (
          <SlidesPlayer lessonId={l.id} slides={l.content.slides} onCompleted={completed} onExit={exit} look={look} narration={l.narration} unitTitle={unit?.title} unitColor={unitColor} seen={unit?.lessons.find((x) => x.id === id)?.state === 'COMPLETED'} />
        ) : l.type === 'VIDEO' && l.video ? (
          <>
            <PHead onExit={exit} progress={0} />
            <Eyebrow>Aula em vídeo · Fastlearning</Eyebrow>
            <Text weight="black" size={23} style={{ lineHeight: 29 }}>{l.video.title ?? l.title}</Text>
            <VideoPlayer lessonId={l.id} video={l.video} description={l.description} onCompleted={completed} />
            <Guide mood="wave" look={look} text="Vídeo curto e direto ao ponto. Depois, a prática fixa o que você viu." />
          </>
        ) : l.type === 'PRACTICE' && l.questionSource === 'GENERATED' && l.generators?.length ? (
          <>
            <GeneratedPractice lessonId={l.id} generators={l.generators} count={l.questionCount ?? 8} look={look} onExit={exit}
              header={<View style={{ gap: 8 }}><Eyebrow>{practiceEyebrow(l.generators ?? [])}</Eyebrow><Text weight="black" size={23} style={{ lineHeight: 29 }}>{l.title}</Text></View>}
              onFinished={async () => { await refresh(); exit(); }}
              onNext={async (next) => { await refresh(); router.replace(`/etapa/${next}`); }} />
          </>
        ) : l.type === 'PRACTICE' && l.questions?.length ? (
          <PracticePlayer lessonId={l.id} questions={l.questions} look={look} narration={l.narration} eyebrow={t?.infinitePractice.drillLabel || 'Prática'} onExit={exit}
            onFinished={async (next) => { await refresh(); if (firstToday.current) { firstToday.current = false; setDone({ completed: true, next: { lessonId: next } }); setStage('streak'); } else if (next) router.replace(`/etapa/${next}`); else exit(); }} />
        ) : (
          <>
            <PHead onExit={exit} progress={0} />
            <GlassCard style={{ padding: 16 }}><Text style={{ color: P.muted }}>{l.type === 'VIDEO' ? 'O vídeo desta etapa ainda não foi definido.' : l.type === 'PRACTICE' ? 'Esta prática é gerada no aparelho e ainda não está disponível.' : 'Este conteúdo ainda não está disponível.'}</Text></GlassCard>
          </>
        )
      )}
    </Screen>
  );
}

const MIC_GENERATORS = ['tune', 'sing', 'sing_steps', 'voice', 'guitar'];
/** Título da prática gerada: ouvido, microfone ou os dois. */
function practiceEyebrow(gens: string[]) {
  const mic = gens.some((g) => MIC_GENERATORS.includes(g));
  const ear = gens.some((g) => !MIC_GENERATORS.includes(g));
  return mic && ear ? 'Prática de ouvido e microfone' : mic ? 'Prática com microfone' : 'Prática de ouvido';
}
