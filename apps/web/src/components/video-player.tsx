'use client';

import { useEffect, useRef, useState } from 'react';
import { VIDEO_LOAD_ERROR, createWatchTracker, errorMessage, type LessonVideo, type VideoProgressResult } from '@folks/shared';
import type { VimeoUrl } from '@vimeo/player';
import { useSession } from '@/lib/session';
import { Bar } from './proto/ui';

/**
 * Etapa de vídeo (Vimeo). O tempo assistido em reprodução contínua vai para a API a cada 10 s;
 * a API aplica o anti-pulo e conclui a etapa ao atingir a % mínima (padrão 90%).
 */
export function VideoPlayer({ lessonId, video, description, onCompleted }: { lessonId: string; video: LessonVideo; description?: string | null; onCompleted: (r: VideoProgressResult) => void }) {
  const { api } = useSession();
  const frame = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tracker = useRef(createWatchTracker(video));
  const finished = useRef(onCompleted);
  useEffect(() => { finished.current = onCompleted; });

  useEffect(() => {
    if (!frame.current || !video.embedUrl) return;
    let alive = true;
    let completed = false;
    // o player manda "pausa" junto com o "fim": só a resposta do fim traz o XP e a próxima etapa
    let finishing = false;
    let player: import('@vimeo/player').default | null = null;
    const t = tracker.current;
    const send = async (ended = false) => {
      if (completed || (finishing && !ended)) return;
      if (ended) finishing = true;
      try {
        const r = await api.learning.videoProgress(lessonId, t.watched, ended);
        if (!ended && finishing) return;
        if (r.completed && alive) {
          completed = true;
          setDone(true);
          finished.current(r);
        }
      } catch (e) { if (alive) setErr(errorMessage(e)); } finally { if (ended) finishing = false; }
    };
    // o SDK mexe em window: carrega só no navegador
    import('@vimeo/player').then(({ default: Player }) => {
      if (!alive || !frame.current) return;
      player = new Player(frame.current, { url: video.embedUrl as VimeoUrl, responsive: true, dnt: true, title: false, byline: false, portrait: false });
      // vídeo privado, apagado ou "não listado" sem o código de acesso
      player.ready().catch(() => { if (alive) setErr(VIDEO_LOAD_ERROR); });
      player.on('timeupdate', ({ seconds, duration }: { seconds: number; duration: number }) => {
        t.tick(seconds, duration);
        setPct(t.pctWatched);
        if (t.shouldReport()) void send();
      });
      player.on('ended', () => { t.end(); setPct(t.pctWatched); void send(true); });
      player.on('pause', () => void send());
    });
    return () => { alive = false; void player?.destroy(); };
  }, [api, lessonId, video]);

  if (!video.embedUrl) return <div className="card notice"><p>O vídeo desta etapa ainda não foi definido.</p></div>;
  const required = !!video.durationSeconds;
  return (
    <>
      {description && <p className="sub">{description}</p>}
      <div ref={frame} style={{ overflow: 'hidden', borderRadius: 22, border: '1px solid var(--line)', background: '#000' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Bar value={done ? 100 : pct} style={{ flex: 1 }} />
        <span className="count">{done ? 'Concluído' : `${Math.round(pct)}% assistido`}</span>
      </div>
      {!done && required && <p className="sub" style={{ fontSize: 14 }}>Assista pelo menos {video.minWatchPct ?? 90}% do vídeo para concluir a etapa. Pular a barra não conta.</p>}
      {err && <p role="alert" style={{ color: 'var(--red)', fontWeight: 700 }}>{err}</p>}
    </>
  );
}
