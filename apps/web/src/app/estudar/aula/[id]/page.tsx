'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { checkActivityOf, type CatalogHome, type VideoProgressResult } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { QuickCheck } from '@/components/activity';
import { PracticePlayer } from '@/components/practice-player';
import { SlidesPlayer } from '@/components/slides-player';
import { VideoPlayer } from '@/components/video-player';
import { Guide, Tint, themeCols } from '@/components/proto/ui';
import { PHead, StreakView, WinHero } from '@/components/proto/lesson-ui';

type Stage = 'play' | 'win' | 'streak';

/** Uma etapa da trilha em tela cheia, na cor do planeta: aula em telas, vídeo ou prática. */
export default function AulaPage() {
  const { id } = useParams<{ id: string }>();
  const { api } = useSession();
  const router = useRouter();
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
  const exit = () => router.push(l ? `/estudar/curso/${l.courseId}` : '/estudar');
  const goNext = (next?: string | null) => (next ? router.replace(`/estudar/aula/${next}`) : exit());
  function afterWin(next?: string | null) {
    if (firstToday.current) { firstToday.current = false; setStage('streak'); return; }
    goNext(next);
  }
  const nextId = done?.next?.lessonId ?? null;
  const col = { display: 'flex', flexDirection: 'column', gap: 12 } as const;

  return (
    <>
      {t && <Tint th={cols[0]} th2={cols[3]} />}
      <div className="wrap themed">
        {q.isLoading ? <Loading /> : q.error ? <><PHead onExit={exit} progress={0} /><ErrorBox error={q.error} onRetry={() => q.refetch()} /></> : l && (
          stage === 'streak' ? (
            <>
              <StreakView streak={home.data?.progress.streakDays ?? 1} days={home.data?.progress.last7Days ?? []} />
              <div style={col}><button className="btn green" onClick={() => goNext(nextId)}>Continuar</button></div>
            </>
          ) : stage === 'win' && done ? (
            <>
              <div className="center">
                <WinHero title={l.type === 'VIDEO' ? 'Vídeo concluído!' : 'Aula concluída!'} xp={done.alreadyCompleted ? 0 : done.gamification?.xpEarned ?? 0} look={look} />
                <p className="sub">{nextId ? 'Agora é praticar para fixar.' : 'Você chegou ao fim desta parte da trilha.'}</p>
              </div>
              {l.type === 'VIDEO' && check && <div className="card slide"><QuickCheck check={check} onEnd={() => undefined} /></div>}
              <div style={col}><button className="btn green" onClick={() => afterWin(nextId)}>Continuar</button></div>
            </>
          ) : l.type === 'LESSON' && l.content?.slides?.length ? (
            <SlidesPlayer lessonId={l.id} slides={l.content.slides} onCompleted={completed} onExit={exit} look={look} narration={l.narration} unitTitle={unit?.title} unitColor={unitColor} seen={unit?.lessons.find((x) => x.id === id)?.state === 'COMPLETED'} />
          ) : l.type === 'VIDEO' && l.video ? (
            <>
              <PHead onExit={exit} progress={0} />
              <span className="eyebrow">Aula em vídeo · Fastlearning</span>
              <h1 className="qtitle">{l.video.title ?? l.title}</h1>
              <VideoPlayer lessonId={l.id} video={l.video} description={l.description} onCompleted={completed} />
              <Guide mood="wave" look={look}>Vídeo curto e direto ao ponto. Depois, a prática fixa o que você viu.</Guide>
            </>
          ) : l.type === 'PRACTICE' && l.questions?.length ? (
            <PracticePlayer lessonId={l.id} questions={l.questions} look={look} narration={l.narration} eyebrow={t?.infinitePractice.drillLabel || 'Prática'} onExit={exit}
              onFinished={async (next) => { await refresh(); if (firstToday.current) { firstToday.current = false; setDone({ completed: true, next: { lessonId: next } } as VideoProgressResult); setStage('streak'); } else goNext(next); }} />
          ) : (
            <>
              <PHead onExit={exit} progress={0} />
              <div className="card notice"><p>{l.type === 'VIDEO' ? 'O vídeo desta etapa ainda não foi definido.' : l.type === 'PRACTICE' ? 'Esta prática é gerada no aparelho e ainda não está disponível.' : 'Este conteúdo ainda não está disponível.'}</p><Link className="btn glass" href={`/estudar/curso/${l.courseId}`}>Voltar à trilha</Link></div>
            </>
          )
        )}
      </div>
    </>
  );
}
