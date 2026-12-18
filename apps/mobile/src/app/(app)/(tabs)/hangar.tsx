import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Svg, { Defs, Ellipse, RadialGradient, Stop, SvgXml } from 'react-native-svg';
import { HANGAR_SLOTS, colors, errorMessage, outfitOf, type AvatarSlot, type HangarItem } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Astronaut, type AstroMood } from '@/components/space/astronaut';
import { LOCK_SVG, accessorySvg } from '@folks/shared';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { Bar, Chip, GlassCard, Hud, P } from '@/components/proto';

/**
 * Hangar (personalização do astronauta), como no protótipo: traje, detalhes, viseira, cabeça e costas.
 * Os itens liberam por nível (cada 200 XP sobe um nível); alguns podem ser exclusivos do Premium.
 * A roupa escolhida aparece no astronauta de todas as telas.
 */
export default function HangarScreen() {
  const { api } = useSession();
  const qc = useQueryClient();
  const hangar = useQuery({ queryKey: ['hangar'], queryFn: () => api.me.hangar() });
  const progress = useQuery({ queryKey: ['me', 'progress'], queryFn: () => api.me.progress() });
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const [slot, setSlot] = useState<AvatarSlot>('SUIT');
  const [mood, setMood] = useState<AstroMood>('wave');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setMood('idle'), 1600);
    return () => clearTimeout(t);
  }, [mood]);

  const equip = useMutation({
    mutationFn: (item: HangarItem) => api.me.equip(item.id),
    onSuccess: (h) => { qc.setQueryData(['hangar'], h); setMood('celebrate'); setMsg(null); },
    onError: (e) => setMsg(errorMessage(e)),
  });

  if (hangar.isLoading) return <Screen><Loading /></Screen>;
  if (hangar.error) return <Screen><ErrorBox error={hangar.error} onRetry={() => hangar.refetch()} /></Screen>;
  const h = hangar.data!;
  const items = h.slots.find((s) => s.slot === slot)?.items ?? [];
  const p = progress.data;

  function pick(item: HangarItem) {
    if (item.equipped) { setMood('wave'); return; }
    if (!item.unlocked) {
      setMsg(item.premiumOnly && h.level >= item.requiredLevel ? `${item.name} é exclusivo do Premium.` : `${item.name} libera no nível ${item.requiredLevel}. Cada 200 XP sobe um nível.`);
      return;
    }
    equip.mutate(item);
  }

  return (
    <Screen wrap>
      <Hud streak={home.data?.progress.streakDays ?? 0} xp={home.data?.progress.totalXp ?? 0} premium={home.data?.premium} />

      <Pressable onPress={() => setMood((m) => (m === 'celebrate' ? 'wave' : 'celebrate'))} accessibilityRole="button" accessibilityLabel="Tocar no astronauta" style={{ height: 300, alignItems: 'center', justifyContent: 'flex-end' }}>
        <Svg width={280} height={70} style={{ position: 'absolute', bottom: 0 }}>
          <Defs>
            <RadialGradient id="plat" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#9b7bff" stopOpacity={0.55} />
              <Stop offset="0.7" stopColor="#9b7bff" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#9b7bff" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={140} cy={35} rx={140} ry={35} fill="url(#plat)" />
          <Ellipse cx={140} cy={35} rx={100} ry={17} stroke="rgba(255,255,255,0.25)" strokeWidth={2} fill="none" />
        </Svg>
        <Astronaut mood={mood} outfit={outfitOf(h)} width={210} style={{ marginBottom: 6 }} />
      </Pressable>

      <GlassCard style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text weight="black">Nível {h.level}</Text>
          {p && <Text weight="black" style={{ color: P.muted }}>{p.xpInLevel}/{p.xpForNextLevel} XP</Text>}
        </View>
        <Bar value={p?.levelProgressPct ?? 0} />
      </GlassCard>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 2, paddingBottom: 4 }}>
        {HANGAR_SLOTS.map((c) => <Chip key={c.slot} label={c.label} on={c.slot === slot} onPress={() => { setSlot(c.slot); setMsg(null); }} />)}
      </ScrollView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {items.map((it) => <ItemCard key={it.id} item={it} busy={equip.isPending && equip.variables?.id === it.id} onPress={() => pick(it)} />)}
      </View>

      {msg && <Text weight="bold" style={{ color: P.amber }} accessibilityRole="alert">{msg}</Text>}
      <Text size={13} style={{ color: P.dim, textAlign: 'center' }}>Cada 200 XP sobe um nível e libera roupas e acessórios novos. Toque no astronauta pra ver ele reagir.</Text>
    </Screen>
  );
}

function ItemCard({ item, onPress, busy }: { item: HangarItem; onPress: () => void; busy: boolean }) {
  const icon = item.colorHex ? null : accessorySvg(item.key);
  const status = item.equipped ? 'Usando' : item.unlocked ? 'Liberado' : item.premiumOnly ? 'Premium' : `Nível ${item.requiredLevel}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${status}`}
      accessibilityState={{ selected: item.equipped, disabled: !item.unlocked, busy }}
      style={({ pressed }) => [{
        width: '31%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 6,
        borderRadius: 22, borderWidth: item.equipped ? 2 : 1,
        borderColor: item.equipped ? colors.amber : 'rgba(255,255,255,0.12)',
        backgroundColor: item.equipped ? 'rgba(255,176,32,0.1)' : 'rgba(255,255,255,0.05)',
        opacity: item.unlocked ? (busy ? 0.6 : 1) : 0.4,
      }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={{
        width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
        backgroundColor: item.colorHex ?? (item.key === 'nada' ? 'rgba(255,255,255,0.08)' : '#6a4de0'),
        boxShadow: 'inset 0 -5px 0 rgba(0,0,0,0.18), 0 0 0 2px rgba(255,255,255,0.15)',
      }}>
        {icon && <SvgXml xml={icon} width={24} height={24} />}
        {!item.unlocked && (
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }}>
            <SvgXml xml={LOCK_SVG} width={12} height={12} />
          </View>
        )}
      </View>
      <Text weight="black" size={14} numberOfLines={1} style={{ textAlign: 'center' }}>{item.name}</Text>
      <Text size={12} style={{ color: colors.dim }}>{status}</Text>
    </Pressable>
  );
}
