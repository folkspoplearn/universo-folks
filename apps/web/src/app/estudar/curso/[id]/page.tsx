'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { fmt, lessonIcon, nodeIconSvg, orbSvg, planetName, protoShade, type Trail, type TrailLesson } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Astro, Back, Hero, PlanetArt, Raw, Tint, cx, themeCols, vars } from '@/components/proto/ui';

/** zigue-zague das etapas, como no protótipo (off) */
const OFF = [0, -62, -88, -62, 0, 62, 88, 62];
type NodeState = 'done' | 'cur' | 'open' | 'lock';

/** Trilha do curso (course() do protótipo): cabeçalho do planeta, prática infinita, unidades e etapas em caminho. */
export default function CursoPage() {
  const { id } = useParams<{ id: string }>();
  const de = useSearchParams().get('de');
  const { api } = useSession();
  const q = useQuery({ queryKey: ['trail', id], queryFn: () => api.learning.trail(id) });
  const t = q.data;
  const cols = themeCols(t?.planet);
  const q2 = de === 'cursos' ? '?de=cursos' : '';
  return (
    <>
      {t && <Tint th={cols[0]} th2={cols[3]} />}
      <div className="wrap themed">
        {t ? <Back href={`/estudar/planeta/${t.planet.slug}${q2}`}>Planeta {planetName(t.planet.name)}</Back> : <Back href="/estudar">Voltar</Back>}
        {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : t && (
          <>
            <Hero compact a={cols[0]} b={protoShade(cols[1], 0.1)} eyebrow={`Planeta ${planetName(t.planet.name)}`} title={t.course.title}
              art={<PlanetArt visual={t.planet.visual} themeColor={t.planet.themeColor} size={110} />}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <span className="bar" style={{ flex: 1 }}><i style={{ width: `${Math.max(0, Math.min(100, t.progressPct))}%` }} /></span>
                <span className="meta">{Math.round(t.progressPct)}%</span>
              </div>
            </Hero>
            <Infinite t={t} a={cols[0]} />
            {t.access.locked && t.access.reason === 'PREMIUM_REQUIRED' && (
              <div className="card notice">
                <span className="eyebrow">{`Biblioteca ${t.access.requiredPlan ?? t.requiredPlan ?? 'Premium'}`}</span>
                <p>Este curso{t.course.hasCertificate ? ' tem certificado e' : ''} faz parte do {t.access.requiredPlan ?? t.requiredPlan ?? 'Premium'}. Dá uma olhada na trilha e libere quando quiser.</p>
                <Link className="btn" href="/estudar/premium">Conhecer o Premium</Link>
              </div>
            )}
            <TrailMap trail={t} />
          </>
        )}
      </div>
    </>
  );
}

/** .infc: o cartão da Prática infinita (desligado até a primeira aula do curso; ainda não existe na web). */
function Infinite({ t, a }: { t: Trail; a: string }) {
  const on = t.infinitePractice.unlocked;
  const text = on ? 'Em breve: questões sem fim, misturando tudo o que você já estudou.' : t.access.locked ? 'Faz parte do Premium, junto com o curso.' : 'Libera depois da sua primeira aula deste curso.';
  const rec = t.infinitePractice.record;
  const body = (
    <>
      <i><Raw html={nodeIconSvg('inf')} style={{ display: 'contents' }} /></i>
      <span><b>Prática infinita</b><small>{text}</small></span>
      {!!rec && <em>Recorde<b>{rec}</b></em>}
    </>
  );
  return on
    ? <div className="card infc" style={{ ...vars({ '--a': a }), cursor: 'default' }}>{body}</div>
    : <button className="card infc" style={vars({ '--a': a })} disabled aria-label={`Prática infinita. ${text}`}>{body}</button>;
}

function TrailMap({ trail }: { trail: Trail }) {
  const base = themeCols(trail.planet);
  const orbit = trail.planet.visual?.orbitIcons?.length ? trail.planet.visual.orbitIcons : ['star'];
  const accents = [base[2], base[3]];
  const firstId = trail.units[0]?.lessons[0]?.id;
  let k = 0;
  let buddyUnit = -1;
  const units: { u: Trail['units'][number]; nodes: { l: TrailLesson; x: number; st: NodeState }[] }[] = [];
  for (const [ui, u] of trail.units.entries()) {
    const nodes: { l: TrailLesson; x: number; st: NodeState }[] = [];
    for (const l of u.lessons) {
      const x = OFF[k++ % OFF.length];
      const st: NodeState = l.state === 'COMPLETED' ? 'done' : u.locked || l.state === 'LOCKED' ? 'lock' : trail.currentLessonId === l.id ? 'cur' : 'open';
      if (st === 'cur') buddyUnit = ui;
      nodes.push({ l, x, st });
    }
    units.push({ u, nodes });
  }
  const examX = OFF[k % OFF.length];
  return (
    <>
      {units.map(({ u, nodes }, ui) => {
        const col = u.themeColor ?? base[0];
        const buddy = buddyUnit === ui ? nodes.find((n) => n.st === 'cur') : undefined;
        return (
          <div key={u.id} style={{ display: 'contents' }}>
            <div className={cx('unit', u.locked && 'locked')} style={vars({ '--u': col })}>
              <div><span className="eyebrow">Unidade {u.number}</span><h2>{u.title}</h2></div>
              {u.locked ? <span className="lk">{(trail.requiredPlan ?? 'Premium').toUpperCase()}</span> : <Raw className="ub" html={orbSvg(orbit[ui % orbit.length], '#fff')} />}
            </div>
            <div className="trail">
              {!buddy && nodes.map((n, j) => (
                <Raw key={`s${j}`} className="sticker" html={orbSvg(orbit[(j + ui) % orbit.length], j % 2 ? accents[1] : accents[0])} aria-hidden
                  style={{ [n.x <= 0 ? 'right' : 'left']: '4%', top: 20 + j * 120, animationDelay: `-${(j * 1.3).toFixed(1)}s` }} />
              ))}
              {nodes.map((n) => <Node key={n.l.id} l={n.l} x={n.x} st={n.st} col={col} first={n.l.id === firstId} />)}
              {buddy && <div className="buddy" style={{ [buddy.x <= 0 ? 'right' : 'left']: 0, top: 34 }}><Astro look={trail.planet.visual?.look} /></div>}
            </div>
          </div>
        );
      })}
      {trail.exam && <ExamNode t={trail} x={examX} col={base[0]} />}
    </>
  );
}

const TYPE_LABEL: Record<string, string> = { LESSON: 'Aula', VIDEO: 'Vídeo', PRACTICE: 'Prática', INTERACTIVE: 'Interativo' };

function Node({ l, x, st, col, first }: { l: TrailLesson; x: number; st: NodeState; col: string; first: boolean }) {
  const off = st === 'lock';
  const type = TYPE_LABEL[l.type] ?? 'Etapa';
  const icon = nodeIconSvg(st === 'done' ? 'check' : off ? 'lock' : lessonIcon(l));
  const label = `${l.title.toLowerCase().startsWith(type.toLowerCase()) ? '' : `${type}: `}${l.title}${st === 'done' ? ' (concluída)' : off ? ' (bloqueada)' : ''}`;
  return (
    <div className={cx('node', st)} style={{ transform: `translateX(${x}px)`, ...vars({ '--n': col }) }}>
      {st === 'cur' && <span className="start">{first ? 'COMEÇAR' : 'CONTINUAR'}</span>}
      {off ? <button className="nb" disabled aria-label={label} dangerouslySetInnerHTML={{ __html: icon }} /> : <Raw className="nb" aria-label={label} html={icon} href={`/estudar/aula/${l.id}`} />}
      <span className="lbl">{l.title}</span>
    </div>
  );
}

/** A prova final: o último nó da trilha, com o troféu. */
function ExamNode({ t, x, col }: { t: Trail; x: number; col: string }) {
  const e = t.exam!;
  const locked = e.state === 'LOCKED' && !e.passed;
  const soon = e.questionSource === 'GENERATED' && !e.passed; // prova gerada no aparelho: ainda sem tela na web
  const open = !soon && !locked;
  const st: NodeState = e.passed ? 'done' : locked ? 'lock' : 'open';
  const status = e.passed ? `Aprovado com ${e.bestScorePct}%`
    : locked ? (e.lockReason === 'PREMIUM_REQUIRED' ? (t.requiredPlan ?? 'Premium') : 'Conclua a trilha')
      : soon ? 'Desafio final em breve'
        : !e.canAttempt ? (e.nextAttemptAt ? `Nova tentativa em ${fmt.dateTime(e.nextAttemptAt)}` : 'Sem tentativas no momento')
          : e.bestScorePct != null ? `Sua melhor nota: ${e.bestScorePct}%` : `${e.questionCount} questões · nota mínima ${e.passingScore}%`;
  const icon = nodeIconSvg(e.passed ? 'check' : locked ? 'lock' : 'trophy');
  return (
    <div className="trail" style={{ paddingTop: 10 }}>
      <div className={cx('node', st)} style={{ transform: `translateX(${x}px)`, ...vars({ '--n': col }) }}>
        {open ? <Raw className="nb" aria-label={`Prova final: ${e.title}`} html={icon} href={`/estudar/curso/${t.course.id}/prova`} /> : <button className="nb" disabled aria-label={`Prova final: ${e.title}`} dangerouslySetInnerHTML={{ __html: icon }} />}
        <span className="lbl">{e.title}</span>
        <span className="lbl" style={{ fontSize: 12, color: e.passed ? '#ffdc85' : open ? 'var(--amber)' : 'var(--dim)' }}>{open && !e.passed ? (e.canAttempt ? `Fazer a prova · ${status}` : status) : e.passed && t.course.hasCertificate ? `${status} · vale certificado` : status}</span>
      </div>
    </div>
  );
}
