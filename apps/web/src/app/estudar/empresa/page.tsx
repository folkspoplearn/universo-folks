'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { COMPANY_STATUS_LABEL, fmt } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Bar, Guide, Hud, Icon, SecHead } from '@/components/proto/ui';

/** Aba Empresa do colaborador (protótipo): empresa, áreas, trilhas obrigatórias e ranking das áreas. */
export default function EmpresaPage() {
  const { api, user, context } = useSession();
  const q = useQuery({ queryKey: ['me', 'company'], queryFn: () => api.me.company() });
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const hud = <Hud streak={home.data?.progress.streakDays ?? 0} xp={home.data?.progress.totalXp ?? 0} />;
  if (context && context.mode !== 'TENANT') return <div className="wrap">{hud}<div className="card notice"><p>Esta aba é para quem estuda pela empresa.</p></div></div>;
  if (q.isLoading) return <div className="wrap">{hud}<Loading /></div>;
  if (q.error) return <div className="wrap">{hud}<ErrorBox error={q.error} onRetry={() => q.refetch()} /></div>;
  const c = q.data!;
  const pending = c.tracks.filter((t) => t.progress < 1).length;
  const first = (user?.name ?? '').split(' ')[0];
  const ini = c.company.initials ?? c.company.tradeName.slice(0, 2).toUpperCase();

  return (
    <div className="wrap">
      {hud}
      <div className="card cohead">
        <span className="omark" style={{ width: 48, height: 48, fontSize: 17, ...(c.company.color ? { background: c.company.color } : null) }}>{ini}</span>
        <span><b>{c.company.tradeName}</b><small>Biblioteca liberada pela empresa · com certificado</small></span>
      </div>

      <Guide mood={pending ? 'wave' : 'celebrate'}>
        {c.tracks.length === 0
          ? `Oi${first ? `, ${first}` : ''}! Sua empresa ainda não definiu trilhas para você. Enquanto isso, explore os cursos.`
          : pending ? `Você tem ${pending} ${pending === 1 ? 'trilha' : 'trilhas'} pra concluir. Bora?` : 'Todas as trilhas concluídas. Mandou bem!'}
      </Guide>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="card" style={{ padding: 14 }}><span className="count" style={{ letterSpacing: '.08em' }}>SITUAÇÃO</span><b style={{ display: 'block' }}>{c.status ? COMPANY_STATUS_LABEL[c.status] ?? c.status : '—'}</b></div>
        <div className="card" style={{ padding: 14 }}><span className="count" style={{ letterSpacing: '.08em' }}>{c.departments.length > 1 ? 'ÁREAS' : 'ÁREA'}</span><b style={{ display: 'block' }}>{c.departments.map((d) => d.name).join(', ') || 'Sem área'}</b></div>
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <SecHead title="Trilhas obrigatórias" count={`${c.tracks.length} ${c.tracks.length === 1 ? 'trilha' : 'trilhas'}`} />
        <div className="list">
          {c.tracks.length === 0 && <div className="card empty">Nenhuma trilha atribuída ainda.</div>}
          {c.tracks.map((t) => {
            const late = !!t.due && t.progress < 1 && new Date(`${t.due.slice(0, 10)}T23:59:59`) < new Date();
            const body = (
              <>
                <span className="ub" style={{ width: 56, height: 56, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.08)' }}><Icon name="tabTracks" size={30} /></span>
                <span className="tx">
                  <small style={late ? { color: 'var(--red)' } : undefined}>{t.mandatory ? 'Obrigatória' : 'Recomendada'}{t.due ? ` · até ${fmt.dateOnly(t.due)}` : ''}{late ? ' · atrasada' : ''}</small>
                  <b>{t.title}</b>
                  <span className="row2"><Bar value={t.progressPct} style={{ flex: 1 }} /><span className="pct" style={t.progress >= 1 ? { color: 'var(--green)' } : undefined}>{t.progressPct}%</span></span>
                </span>
                <Icon name="r" size={18} style={{ color: 'var(--dim)' }} />
              </>
            );
            return t.courseIds[0]
              ? <Link key={t.assignmentId} className="card track-c" href={`/estudar/curso/${t.courseIds[0]}`} aria-label={`${t.title}, ${t.progressPct}%`}>{body}</Link>
              : <div key={t.assignmentId} className="card track-c">{body}</div>;
          })}
        </div>
      </section>

      {c.ranking.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SecHead title="Ranking das áreas" />
          <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {c.ranking.map((r, i) => (
              <div key={r.departmentId} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <b style={{ width: 24, color: i === 0 ? 'var(--amber)' : 'var(--muted)' }}>{i + 1}º</b>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontWeight: r.isMine ? 800 : 700 }}>{r.name}{r.isMine ? ' (sua área)' : ''}</span>
                  <Bar value={r.completionPct} style={{ height: 6 }} />
                </div>
                <b style={{ fontSize: 13 }}>{r.completionPct}%</b>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
