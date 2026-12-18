import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { nodeIconSvg, protoShade, type Trail } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { Back, Btn, Eyebrow, GlassCard, Gradient, Hero, P, PlanetArt, Tint, alpha, themeCols } from '@/components/proto';
import { TrailMap } from '@/components/space/trail-map';
import { StaticTabBar } from '@/components/tab-bar';
import { planetName } from '@folks/shared';

/** Trilha do curso (course() do protótipo): cabeçalho do planeta, prática infinita, unidades e etapas em caminho. */
export default function Curso() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { api } = useSession();
  const q = useQuery({ queryKey: ['trail', id], queryFn: () => api.learning.trail(id) });
  const t = q.data;
  const cols = themeCols(t?.planet);
  const name = t ? planetName(t.planet.name) : '';
  const back = () => (t ? router.navigate({ pathname: '/planeta/[slug]', params: { slug: t.planet.slug, ...(from ? { from } : {}) } }) : router.back());
  return (
    <View style={{ flex: 1 }}>
      <Screen wrap background={t ? <Tint th={cols[0]} th2={cols[3]} /> : null}>
        <Back label={t ? `Planeta ${name}` : 'Voltar'} onPress={back} />
        {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : t && (
          <>
            <Hero compact a={cols[0]} b={protoShade(cols[1], 0.1)} eyebrow={`Planeta ${name}`} name={t.course.title}
              art={<PlanetArt visual={t.planet.visual} themeColor={t.planet.themeColor} size={110} />}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
                <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.25)', overflow: 'hidden' }}>
                  <View style={{ width: `${Math.max(0, Math.min(100, t.progressPct))}%`, height: '100%', borderRadius: 4, backgroundColor: '#fff' }} />
                </View>
                <Text weight="bold" size={13} style={{ color: '#fff', opacity: 0.9 }}>{Math.round(t.progressPct)}%</Text>
              </View>
            </Hero>
            <Infinite t={t} a={cols[0]} />
            {t.access.locked && t.access.reason === 'PREMIUM_REQUIRED' && (
              <GlassCard style={{ padding: 16, gap: 12 }}>
                <Eyebrow>{`Biblioteca ${t.access.requiredPlan ?? t.requiredPlan ?? 'Premium'}`}</Eyebrow>
                <Text style={{ color: P.muted }}>Este curso{t.course.hasCertificate ? ' tem certificado e' : ''} faz parte do {t.access.requiredPlan ?? t.requiredPlan ?? 'Premium'}. Dá uma olhada na trilha e libere quando quiser.</Text>
                <Btn title="Conhecer o Premium" onPress={() => router.push('/premium')} />
              </GlassCard>
            )}
            <TrailMap trail={t} />
          </>
        )}
      </Screen>
      <StaticTabBar active={from === 'cursos' ? 'planetas' : 'index'} />
    </View>
  );
}

/** .infc: o cartão da Prática infinita (desligado até a primeira aula do curso). */
function Infinite({ t, a }: { t: Trail; a: string }) {
  const on = t.infinitePractice.unlocked;
  const text = on ? 'Em breve: questões sem fim, misturando tudo o que você já estudou.' : t.access.locked ? 'Faz parte do Premium, junto com o curso.' : 'Libera depois da sua primeira aula deste curso.';
  const rec = t.infinitePractice.record;
  return (
    <View accessible accessibilityLabel={`Prática infinita. ${text}`} style={{ borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, opacity: on ? 1 : 0.55 }}>
      <Gradient angle={120} stops={[[alpha(a, 0.3), 0], ['#ffffff0a', 1]]} />
      <View style={{ width: 46, height: 46, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: on ? undefined : 'rgba(255,255,255,0.12)', boxShadow: on ? '0 6px 18px rgba(255,120,80,0.35)' : undefined }}>
        {on && <Gradient angle={135} stops={[['#ffb020', 0], ['#ff5f8f', 1]]} />}
        <View><SvgXml xml={nodeIconSvg('inf')} width={28} height={28} /></View>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="black" size={17}>Prática infinita</Text>
        <Text size={14} style={{ color: P.muted, lineHeight: 19 }}>{text}</Text>
      </View>
      {!!rec && (
        <View style={{ alignItems: 'center' }}>
          <Text weight="black" size={11} style={{ color: P.muted, letterSpacing: 0.9, textTransform: 'uppercase' }}>Recorde</Text>
          <Text weight="black" size={22} style={{ color: P.gold }}>{rec}</Text>
        </View>
      )}
    </View>
  );
}
