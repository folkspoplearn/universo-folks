'use client';

import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { nodeIconSvg, planetName, planetSerie, protoShade, serieName, type CourseCard, type PlanetDetail } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Back, Bar, GoChip, Hero, PlanetArt, Raw, SecHead, Tag, Tint, themeCols, vars } from '@/components/proto/ui';

/** Planeta (theme() do protótipo): cabeçalho colorido com o planeta e o astronauta, e os cursos. */
export default function PlanetaPage() {
  const { slug } = useParams<{ slug: string }>();
  const de = useSearchParams().get('de');
  const { api } = useSession();
  const q = useQuery({ queryKey: ['catalog', 'planet', slug], queryFn: () => api.catalog.planet(slug) });
  const p = q.data;
  const cols = themeCols(p);
  const from = de === 'cursos' ? 'cursos' : '';
  return (
    <>
      {p && <Tint th={cols[0]} th2={cols[3]} />}
      <div className="wrap themed">
        <Back href={from ? '/estudar/planetas' : '/estudar'}>{from ? 'Cursos' : 'Início'}</Back>
        {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : p && <Body p={p} a={cols[0]} b={protoShade(cols[1], 0.1)} from={from} />}
      </div>
    </>
  );
}

function Body({ p, a, b, from }: { p: PlanetDetail; a: string; b: string; from: string }) {
  const router = useRouter();
  const serie = planetSerie(p.name);
  const n = p.courses.length;
  const free = p.accessTier === 'FREE' || p.courses.some((c) => c.accessTier === 'FREE');
  const soon = p.status === 'COMING_SOON' || (n > 0 && p.courses.every((c) => c.status === 'COMING_SOON'));
  const meta = `${n} ${n === 1 ? 'curso' : 'cursos'} · ${serie ? serieName(serie) : soon ? 'em breve' : free ? 'grátis' : 'premium'}`;
  const hasCert = p.courses.some((c) => c.hasCertificate);
  return (
    <>
      <Hero a={a} b={b} title={planetName(p.name)} desc={p.description} meta={meta} art={<PlanetArt visual={p.visual} themeColor={p.themeColor} size={160} soon={soon} />} tags={hasCert ? <Tag kind="cert">Certificado</Tag> : null} />
      <SecHead title="Cursos neste planeta" />
      {soon || !n ? (
        <div className="card notice">
          <p>Os cursos deste planeta estão sendo produzidos. Enquanto isso, o astronauta já está de roupa nova esperando por você.</p>
          <button className="btn glass" onClick={() => router.replace('/estudar')}>Explorar outros planetas</button>
        </div>
      ) : (
        <div className="list">{p.courses.map((c) => <CourseRow key={c.id} c={c} a={a} b={b} from={from} />)}</div>
      )}
    </>
  );
}

/** .tcourse: curso com ícone, descrição, selos ou progresso e o botão "Começar/Continuar". */
function CourseRow({ c, a, b, from }: { c: CourseCard; a: string; b: string; from: string }) {
  const soon = c.status === 'COMING_SOON';
  const pr = c.progressPct ?? 0;
  const go = soon ? 'Em produção' : c.locked ? 'Liberar' : pr >= 100 ? 'Revisar' : pr > 0 ? 'Continuar' : 'Começar';
  const inner = (
    <>
      <Raw className="ic" html={nodeIconSvg(c.icon ?? 'book')} />
      <span><b>{c.title}</b>{!!(c.meta ?? c.description) && <small>{c.meta ?? c.description}</small>}</span>
      <span className="foot">
        {pr > 0 ? <Bar value={pr} /> : (
          <span className="tags">
            {c.accessTier === 'FREE' ? <Tag kind="free">Grátis</Tag> : c.freeUnits > 0 ? <Tag kind="free">{c.freeUnits} {c.freeUnits === 1 ? 'unidade grátis' : 'unidades grátis'}</Tag> : <Tag kind="prem">Premium</Tag>}
            {c.hasCertificate && <Tag kind="cert">Certificado</Tag>}
          </span>
        )}
        <GoChip label={go} kind={soon ? 'soon' : c.locked ? 'prem' : 'go'} />
      </span>
    </>
  );
  const st = vars({ '--a': a, '--b': b });
  if (soon) return <div className="card tcourse" style={st} aria-disabled>{inner}</div>;
  return <Link className="card tcourse" style={st} aria-label={`${c.title}. ${go}`} href={c.locked ? '/estudar/premium' : `/estudar/curso/${c.id}${from ? `?de=${from}` : ''}`}>{inner}</Link>;
}
