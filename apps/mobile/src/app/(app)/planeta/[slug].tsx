import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { nodeIconSvg, protoShade, type CourseCard } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { Back, Bar, Btn, GlassCard, GoChip, Gradient, Hero, P, PlanetArt, SecHead, Tag, Tint, mixHex, themeCols } from '@/components/proto';
import { planetName, planetSerie, serieName } from '@folks/shared';
import { StaticTabBar } from '@/components/tab-bar';

/** Planeta (theme() do protótipo): cabeçalho colorido com o planeta e o astronauta, e os cursos. */
export default function Planeta() {
  const { slug, from } = useLocalSearchParams<{ slug: string; from?: string }>();
  const { api } = useSession();
  const q = useQuery({ queryKey: ['catalog', 'planet', slug], queryFn: () => api.catalog.planet(slug) });
  const p = q.data;
  const cols = themeCols(p);
  const back = () => (router.canGoBack() ? router.back() : router.replace(from === 'cursos' ? '/planetas' : '/'));
  return (
    <View style={{ flex: 1 }}>
    <Screen wrap background={p ? <Tint th={cols[0]} th2={cols[3]} /> : null}>
      <Back label={from === 'cursos' ? 'Cursos' : 'Início'} onPress={back} />
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : p && (() => {
        const a = cols[0], b = protoShade(cols[1], 0.1);
        const serie = planetSerie(p.name);
        const n = p.courses.length;
        const free = p.accessTier === 'FREE' || p.courses.some((c) => c.accessTier === 'FREE');
        const soon = p.status === 'COMING_SOON' || (n > 0 && p.courses.every((c) => c.status === 'COMING_SOON'));
        const meta = `${n} ${n === 1 ? 'curso' : 'cursos'} · ${serie ? serieName(serie) : soon ? 'em breve' : free ? 'grátis' : 'premium'}`;
        return (
          <>
            <Hero a={a} b={b} name={planetName(p.name)} desc={p.description} meta={meta} art={<PlanetArt visual={p.visual} themeColor={p.themeColor} size={160} soon={soon} />}
              tags={p.courses.some((c) => c.hasCertificate) ? <Tag kind="cert">Certificado</Tag> : null} />
            <SecHead title="Cursos neste planeta" />
            {soon || !n ? (
              <GlassCard style={{ padding: 16, gap: 12 }}>
                <Text style={{ color: P.muted }}>Os cursos deste planeta estão sendo produzidos. Enquanto isso, o astronauta já está de roupa nova esperando por você.</Text>
                <Btn kind="glass" title="Explorar outros planetas" onPress={() => router.replace('/')} />
              </GlassCard>
            ) : (
              <View style={{ gap: 10 }}>{p.courses.map((c) => <CourseRow key={c.id} c={c} a={a} b={b} />)}</View>
            )}
          </>
        );
      })()}
    </Screen>
    <StaticTabBar active={from === 'cursos' ? 'planetas' : 'index'} />
    </View>
  );
}

/** .tcourse: curso com ícone, descrição, selos ou progresso e o botão "Começar/Continuar". */
function CourseRow({ c, a, b }: { c: CourseCard; a: string; b: string }) {
  const soon = c.status === 'COMING_SOON';
  const p = c.progressPct ?? 0;
  const go = soon ? 'Em produção' : c.locked ? 'Liberar' : p >= 100 ? 'Revisar' : p > 0 ? 'Continuar' : 'Começar';
  const { from } = useLocalSearchParams<{ from?: string }>();
  const open = () => router.push(c.locked && !soon ? '/premium' : { pathname: '/curso/[id]', params: { id: c.id, ...(from ? { from } : {}) } });
  return (
    <Pressable onPress={soon ? undefined : open} disabled={soon} accessibilityRole="button" accessibilityLabel={`${c.title}. ${go}`}
      style={({ pressed }) => [{ backgroundColor: P.glass, borderWidth: 1, borderColor: P.line, borderRadius: 22, padding: 14, gap: 10, transform: [{ translateY: pressed ? 2 : 0 }] }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 56, height: 56, borderRadius: 16, boxShadow: `0 4px 0 ${mixHex(b.slice(0, 7), '#000000', 0.7)}` }}>
          <View style={{ flex: 1, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Gradient angle={140} stops={[[a, 0], [b, 1]]} />
            <View><SvgXml xml={nodeIconSvg(c.icon ?? 'book')} width={28} height={28} /></View>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="black" size={17} style={{ lineHeight: 21 }}>{c.title}</Text>
          {!!(c.meta ?? c.description) && <Text size={13} style={{ color: P.muted, marginTop: 2 }}>{c.meta ?? c.description}</Text>}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        {p > 0 ? <View style={{ flex: 1 }}><Bar value={p} /></View> : (
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
            {c.accessTier === 'FREE' ? <Tag kind="free">Grátis</Tag> : c.freeUnits > 0 ? <Tag kind="free">{c.freeUnits} {c.freeUnits === 1 ? 'unidade grátis' : 'unidades grátis'}</Tag> : <Tag kind="prem">Premium</Tag>}
            {c.hasCertificate && <Tag kind="cert">Certificado</Tag>}
          </View>
        )}
        <GoChip label={go} kind={soon ? 'soon' : c.locked ? 'prem' : 'go'} />
      </View>
    </Pressable>
  );
}
