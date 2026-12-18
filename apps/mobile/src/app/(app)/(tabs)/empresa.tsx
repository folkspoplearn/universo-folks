import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { COMPANY_STATUS_LABEL, colors, fmt, radius } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Guide } from '@/components/space/guide';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { Bar, GlassCard, Hud, P, SecHead } from '@/components/proto';

/** Aba Empresa do colaborador (protótipo): empresa, áreas, trilhas obrigatórias e ranking das áreas. */
export default function Empresa() {
  const { api, user } = useSession();
  const q = useQuery({ queryKey: ['me', 'company'], queryFn: () => api.me.company() });
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  if (q.isLoading) return <Screen><Loading /></Screen>;
  if (q.error) return <Screen><ErrorBox error={q.error} onRetry={() => q.refetch()} /></Screen>;
  const c = q.data!;
  const brand = c.company.color ?? colors.purple;
  const pending = c.tracks.filter((t) => t.progress < 1).length;
  const first = (user?.name ?? '').split(' ')[0];

  return (
    <Screen wrap>
      <Hud streak={home.data?.progress.streakDays ?? 0} xp={home.data?.progress.totalXp ?? 0} />
      <GlassCard style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: radius.md, backgroundColor: brand, alignItems: 'center', justifyContent: 'center' }}>
          <Text weight="black" size={18} style={{ color: '#fff' }}>{c.company.initials ?? c.company.tradeName.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="black" size={19}>{c.company.tradeName}</Text>
          <Text tone="muted" size={13}>Biblioteca liberada pela empresa · com certificado</Text>
        </View>
      </GlassCard>

      <View>
        <Guide
          mood={pending ? 'wave' : 'celebrate'}
          text={c.tracks.length === 0
            ? `Oi${first ? `, ${first}` : ''}! Sua empresa ainda não definiu trilhas para você. Enquanto isso, explore os cursos.`
            : pending ? `Você tem ${pending} ${pending === 1 ? 'trilha' : 'trilhas'} pra concluir. Bora?` : 'Todas as trilhas concluídas. Mandou bem!'}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <GlassCard style={{ flex: 1, gap: 2, padding: 14 }}>
          <Text tone="muted" size={12} weight="bold">SITUAÇÃO</Text>
          <Text weight="black">{c.status ? COMPANY_STATUS_LABEL[c.status] ?? c.status : '—'}</Text>
        </GlassCard>
        <GlassCard style={{ flex: 1, gap: 2, padding: 14 }}>
          <Text tone="muted" size={12} weight="bold">{c.departments.length > 1 ? 'ÁREAS' : 'ÁREA'}</Text>
          <Text weight="black" numberOfLines={2}>{c.departments.map((d) => d.name).join(', ') || 'Sem área'}</Text>
        </GlassCard>
      </View>

      <SecHead title="Trilhas obrigatórias" right={<Text weight="bold" size={13} style={{ color: P.dim }}>{c.tracks.length} {c.tracks.length === 1 ? 'trilha' : 'trilhas'}</Text>} />
      <View style={{ gap: 10, marginTop: -8 }}>
        {c.tracks.length === 0 && <GlassCard style={{ padding: 16 }}><Text tone="muted">Nenhuma trilha atribuída ainda.</Text></GlassCard>}
        {c.tracks.map((t) => {
          const late = t.due && t.progress < 1 && new Date(`${t.due.slice(0, 10)}T23:59:59`) < new Date();
          return (
            <Pressable key={t.assignmentId} disabled={!t.courseIds[0]} onPress={() => router.push(`/curso/${t.courseIds[0]}`)} accessibilityRole="button" accessibilityLabel={`${t.title}, ${t.progressPct}%`}>
              <GlassCard style={{ gap: 8, padding: 14 }}>
                <Text size={12} weight="bold" tone={late ? 'red' : 'amber'}>
                  {t.mandatory ? 'Obrigatória' : 'Recomendada'}{t.due ? ` · até ${fmt.dateOnly(t.due)}` : ''}{late ? ' · atrasada' : ''}
                </Text>
                <Text weight="black" size={16}>{t.title}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}><Bar value={t.progressPct} colors={t.progress >= 1 ? [colors.green, '#9df0c0'] : undefined} /></View>
                  <Text weight="black" size={12} style={{ color: t.progress >= 1 ? colors.green : P.amber }}>{t.progressPct}%</Text>
                </View>
              </GlassCard>
            </Pressable>
          );
        })}
      </View>

      {c.ranking.length > 0 && (
        <>
          <SecHead title="Ranking das áreas" />
          <GlassCard style={{ gap: 12, padding: 16, marginTop: -8 }}>
            {c.ranking.map((r, i) => (
              <View key={r.departmentId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text weight="black" tone={i === 0 ? 'amber' : 'muted'} style={{ width: 22 }}>{i + 1}º</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text weight={r.isMine ? 'black' : 'bold'}>{r.name}{r.isMine ? ' (sua área)' : ''}</Text>
                  <Bar value={r.completionPct} height={6} colors={r.isMine ? undefined : [colors.blue, '#7fb4ff']} />
                </View>
                <Text weight="black" size={13}>{r.completionPct}%</Text>
              </View>
            ))}
          </GlassCard>
        </>
      )}
    </Screen>
  );
}
