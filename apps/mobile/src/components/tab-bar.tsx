import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ProtoIcon } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Text } from './ui';
import { Icon, P } from './proto';

export type TabKey = 'index' | 'planetas' | 'hangar' | 'empresa' | 'premium' | 'ajustes';
export const TAB_ICONS: Record<TabKey, ProtoIcon> = { index: 'tabHome', planetas: 'tabCourses', hangar: 'tabHangar', empresa: 'tabOrg', premium: 'tabPrem', ajustes: 'tabCfg' };
export const TAB_TITLES: Record<TabKey, string> = { index: 'Início', planetas: 'Cursos', hangar: 'Hangar', empresa: 'Empresa', premium: 'Premium', ajustes: 'Ajustes' };
const TAB_PATHS: Record<TabKey, string> = { index: '/', planetas: '/planetas', hangar: '/hangar', empresa: '/empresa', premium: '/premium', ajustes: '/ajustes' };

/** nav.tabs do protótipo: barra escura translúcida, 5 abas com ícone colorido e a ativa destacada. */
export function TabBarView({ items, active, onPress }: { items: { key: string; name: TabKey; title: string }[]; active?: string; onPress: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: 'rgba(12,14,40,0.9)', borderTopWidth: 1, borderTopColor: P.line, paddingBottom: insets.bottom, paddingHorizontal: 8, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 560, flexDirection: 'row', gap: 2, paddingVertical: 8 }} accessibilityRole="tablist">
        {items.map((r) => {
          const on = active === r.key;
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={r.title} onPress={() => onPress(r.key)}
              style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 6, borderRadius: 14, backgroundColor: on ? 'rgba(255,255,255,0.07)' : 'transparent' }}>
              <Icon name={TAB_ICONS[r.name] ?? 'tabHome'} size={26} style={on ? undefined : { opacity: 0.6, filter: [{ grayscale: 0.6 }] }} />
              <Text weight="bold" size={10.5} style={{ color: on ? P.ink : P.dim }}>{r.title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** As abas do aluno (Empresa para quem estuda pela empresa, Premium para o B2C). */
export function useTabKeys(): TabKey[] {
  const { context } = useSession();
  return ['index', 'planetas', 'hangar', context?.mode === 'TENANT' ? 'empresa' : 'premium', 'ajustes'];
}

/** A barra nas telas de fora das abas (planeta e trilha), com a aba de onde a pessoa veio acesa. */
export function StaticTabBar({ active }: { active: TabKey }) {
  const keys = useTabKeys();
  return <TabBarView items={keys.map((k) => ({ key: k, name: k, title: TAB_TITLES[k] }))} active={active} onPress={(k) => router.navigate(TAB_PATHS[k as TabKey] as never)} />;
}
