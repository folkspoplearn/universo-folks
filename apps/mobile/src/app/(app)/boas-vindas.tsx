import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DAILY_GOALS , planetName } from '@folks/shared';
import { useSession } from '@/lib/session';
import { flagStore, welcomeKey } from '@/lib/secure';
import { Screen, Text } from '@/components/ui';
import { Field } from '@/components/fields';
import { Guide } from '@/components/space/guide';
import { Btn, P, PlanetArt } from '@/components/proto';

/** welcome() do protótipo: 4 passos (apresentação, nome, meta diária e por onde começar). */
const GOALS: Record<number, [string, string]> = { 20: ['5 min por dia', 'Leve'], 50: ['10 min por dia', 'Regular'], 100: ['15 min por dia', 'Puxado'], 150: ['20 min ou mais', 'Intenso'] };

export default function BoasVindas() {
  const { api, user } = useSession();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.me.get() });
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences() });
  const planets = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [name, setName] = useState('');
  const saveName = useMutation({ mutationFn: (displayName: string) => api.me.update({ displayName }), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); } });
  const saveGoal = useMutation({ mutationFn: (g: (typeof DAILY_GOALS)[number]) => api.me.updatePreferences({ dailyGoalXp: g }), onSuccess: (p) => { qc.setQueryData(['me', 'preferences'], p); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); } });
  const nick = (me.data?.displayName || name).trim();

  async function done(go?: () => void) {
    if (user) await flagStore.set(welcomeKey(user.id));
    if (go) go(); else router.replace('/');
  }

  const free = (planets.data?.items ?? []).filter((p) => !p.comingSoon && !p.locked && p.badges.includes('GRATIS')).slice(0, 5);
  const [mood, line] =
    step === 0 ? ['wave', 'Oi! Eu sou o astronauta da Folks. Vou te acompanhar pelo universo.'] as const
      : step === 1 ? ['idle', 'Como você quer que eu te chame?'] as const
        : step === 2 ? ['idle', `${nick ? `Prazer, ${nick}! ` : ''}Quanto tempo por dia você quer estudar?`] as const
          : ['celebrate', 'Por onde você quer começar? Todos esses são grátis.'] as const;

  return (
    <Screen wrap refresh={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 36 }}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Passo ${step + 1} de 4`}>
          {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 26, height: 6, borderRadius: 3, backgroundColor: i <= step ? '#ffb020' : 'rgba(255,255,255,0.18)' }} />)}
        </View>
        {step < 3 && <Pressable onPress={() => done()} accessibilityRole="button" hitSlop={8} style={{ paddingVertical: 6, paddingHorizontal: 4 }}><Text weight="bold" size={15} style={{ color: P.muted }}>Pular</Text></Pressable>}
      </View>
      <Guide mood={mood} size={110} text={line} />
      <View style={{ gap: 12 }}>
        {step === 0 && (
          <>
            <Text weight="black" size={32} style={{ textAlign: 'center', lineHeight: 37, letterSpacing: -0.3 }} accessibilityRole="header">Aprender um pouco todo dia</Text>
            <Text style={{ color: P.muted, textAlign: 'center', lineHeight: 23 }}>Lições de 3 a 5 minutos, com prática de verdade. Cada planeta é um tema: música, matemática, carreira e muito mais.</Text>
            <Btn title="Bora começar" onPress={() => setStep(1)} />
          </>
        )}
        {step === 1 && (
          <>
            <Field label="Seu nome ou apelido" value={name} onChangeText={setName} maxLength={20} placeholder="Ex.: João" autoComplete="given-name" />
            <Btn title="Continuar" loading={saveName.isPending} disabled={!name.trim()} onPress={async () => { try { await saveName.mutateAsync(name.trim()); } catch { /* segue sem salvar */ } setStep(2); }} />
            <Btn kind="glass" title="Pular" onPress={() => setStep(2)} />
          </>
        )}
        {step === 2 && (
          <>
            <View style={{ gap: 10 }}>
              {DAILY_GOALS.map((g) => {
                const on = prefs.data?.dailyGoalXp === g;
                return (
                  <Pressable key={g} onPress={async () => { try { await saveGoal.mutateAsync(g); } catch { /* fica a meta padrão */ } setStep(3); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={{ gap: 2, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5, borderColor: on ? '#ffb020' : 'rgba(255,255,255,0.12)', backgroundColor: on ? 'rgba(255,176,32,0.12)' : 'rgba(255,255,255,0.06)' }}>
                    <Text weight="black" size={17}>{GOALS[g][0]}</Text>
                    <Text size={14} style={{ color: P.muted }}>{GOALS[g][1]} · meta de {g} XP</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text size={13} style={{ color: P.dim, textAlign: 'center' }}>Dá pra mudar depois em Ajustes.</Text>
          </>
        )}
        {step === 3 && (
          <>
            <View style={{ gap: 10 }}>
              {free.map((p) => (
                <Pressable key={p.id} onPress={() => done(() => router.replace({ pathname: '/planeta/[slug]', params: { slug: p.slug } }))} accessibilityRole="button"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.06)' }}>
                  <PlanetArt visual={p.visual} themeColor={p.themeColor} size={56} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text weight="black" size={17}>{planetName(p.name)}</Text>
                    <Text size={14} style={{ color: P.muted }} numberOfLines={2}>{p.description}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
            <Btn kind="glass" title="Prefiro explorar os planetas" onPress={() => done()} />
          </>
        )}
      </View>
    </Screen>
  );
}
