import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import type { PlanetCard } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, F, Loading, Screen, Text } from '@/components/ui';
import { Bar, Chip, GlassCard, Gradient, Hud, Icon, P, PlanetArt, Tag, alpha, themeCols } from '@/components/proto';
import { planetName, planetSerie, serieName } from '@folks/shared';

type Filter = 'todos' | 'andamento' | 'vida' | 'trabalho' | 'escola' | 'free' | 'prem' | 'cert';
const FILTERS: [Filter, string][] = [['todos', 'Todos'], ['andamento', 'Em andamento'], ['vida', 'Para a vida'], ['trabalho', 'Para o trabalho'], ['escola', 'Para a escola'], ['free', 'Grátis'], ['prem', 'Premium'], ['cert', 'Com certificado']];
const CAT: Partial<Record<Filter, string>> = { vida: 'para-a-vida', trabalho: 'para-o-trabalho', escola: 'para-a-escola' };

function match(p: PlanetCard, f: Filter) {
  if (f === 'todos') return true;
  if (f === 'andamento') return p.inProgress;
  if (CAT[f]) return p.category.slug === CAT[f];
  if (f === 'free') return p.badges.includes('GRATIS');
  if (f === 'prem') return p.badges.includes('PREMIUM');
  return p.badges.includes('CERTIFICADO');
}
export const planetMeta = (p: PlanetCard) => {
  const s = planetSerie(p.name);
  return `${p.courseCount} ${p.courseCount === 1 ? 'curso' : 'cursos'} · ${s ? serieName(s) : p.comingSoon ? 'em breve' : p.badges.includes('GRATIS') ? 'grátis' : 'premium'}`;
};

/** Cursos (courses() do protótipo): busca, filtros em pílulas e a lista de planetas. */
export default function Planetas() {
  const { api, context } = useSession();
  const inCompany = context?.mode === 'TENANT';
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const q = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [f, setF] = useState<Filter>('todos');
  const [text, setText] = useState('');
  const all = useMemo(() => q.data?.items ?? [], [q.data]);
  const filters = FILTERS.filter(([k]) => (!inCompany || !['vida', 'trabalho', 'free', 'prem'].includes(k)) && (k !== 'escola' || all.some((p) => match(p, 'escola'))));
  const term = text.trim().toLowerCase();
  const list = all.filter((p) => match(p, f) && (!term || p.name.toLowerCase().includes(term) || (p.description ?? '').toLowerCase().includes(term)));
  const h = home.data;
  return (
    <Screen wrap>
      <Hud streak={h?.progress.streakDays ?? 0} xp={h?.progress.totalXp ?? 0} premium={h?.premium} />
      <View>
        <Text weight="black" size={28} style={{ letterSpacing: -0.3 }}>{inCompany ? 'Planetas da empresa' : 'Escolha seu planeta'}</Text>
        <Text style={{ color: P.muted, marginTop: 4, lineHeight: 23 }}>{inCompany ? 'Os temas que a sua empresa liberou pra você.' : 'Cada planeta é um tema. Entre nele pra ver os cursos.'}</Text>
      </View>
      <View>
        <Icon name="search" size={20} color={P.dim} style={{ position: 'absolute', left: 15, top: 16, zIndex: 1 }} />
        <TextInput value={text} onChangeText={setText} placeholder="Buscar tema ou curso" placeholderTextColor={P.dim} accessibilityLabel="Buscar tema ou curso" autoCorrect={false}
          style={{ paddingVertical: 14, paddingLeft: 46, paddingRight: 16, borderRadius: 16, backgroundColor: P.glass, borderWidth: 1, borderColor: P.line2, color: P.ink, fontFamily: F.semibold, fontSize: 16 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 2, paddingBottom: 4 }}>
        {filters.map(([k, l]) => <Chip key={k} label={l} n={all.filter((p) => match(p, k)).length} on={f === k} onPress={() => setF(k)} />)}
      </ScrollView>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !list.length ? (
        <GlassCard style={{ padding: 22 }}><Text style={{ color: P.muted, textAlign: 'center' }}>{f === 'andamento' && !term ? 'Você ainda não começou nenhum curso. Escolha um planeta em "Todos".' : `Nada encontrado${term ? ` para "${text.trim()}"` : ''}. Tente outro nome ou filtro.`}</Text></GlassCard>
      ) : (
        <View style={{ gap: 10 }}>
          <Text weight="bold" size={13} style={{ color: P.dim }}>{list.length} {list.length > 1 ? 'planetas' : 'planeta'}</Text>
          {list.map((p) => <ThemeRow key={p.id} p={p} />)}
        </View>
      )}
    </Screen>
  );
}

/** .theme-row: planeta com o astronauta, nome, cursos, selos e progresso. */
function ThemeRow({ p }: { p: PlanetCard }) {
  const c = themeCols(p)[0];
  return (
    <Pressable onPress={() => router.push({ pathname: '/planeta/[slug]', params: { slug: p.slug, from: 'cursos' } })} accessibilityRole="button" accessibilityLabel={`Planeta ${planetName(p.name)}`}
      style={({ pressed }) => ({ borderRadius: 22, borderWidth: 1, borderColor: alpha(c, 0.4), overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, paddingRight: 14, paddingBottom: 12, paddingLeft: 8, opacity: p.comingSoon ? 0.7 : 1, transform: [{ translateY: pressed ? 2 : 0 }] })}>
      <Gradient angle={120} stops={[[alpha(c, 0.18), 0], ['#ffffff08', 1]]} />
      <PlanetArt visual={p.visual} themeColor={p.themeColor} size={88} soon={p.comingSoon} />
      <View style={{ flex: 1 }}>
        <Text weight="black" size={18} style={{ lineHeight: 22 }}>{p.name}</Text>
        <Text size={13} style={{ color: P.muted, marginTop: 2 }}>{planetMeta(p)}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 7 }}>
          {p.badges.includes('GRATIS') && <Tag kind="free">Grátis</Tag>}
          {p.badges.includes('PREMIUM') && <Tag kind="prem">Premium</Tag>}
          {p.badges.includes('CERTIFICADO') && <Tag kind="cert">Certificado</Tag>}
          {p.comingSoon && <Tag>Em breve</Tag>}
        </View>
        {p.progressPct > 0 && <View style={{ marginTop: 8 }}><Bar value={p.progressPct} height={6} /></View>}
      </View>
      <Icon name="r" size={18} color={P.dim} />
    </Pressable>
  );
}
