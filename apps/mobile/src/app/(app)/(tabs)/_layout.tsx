import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { colors } from '@folks/shared';
import { useSession } from '@/lib/session';
import { TAB_TITLES, TabBarView, type TabKey } from '@/components/tab-bar';

function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const items = state.routes
    .filter((r) => (descriptors[r.key].options as { href?: unknown }).href !== null)
    .map((r) => ({ key: r.key, name: r.name as TabKey, title: descriptors[r.key].options.title ?? TAB_TITLES[r.name as TabKey] }));
  const cur = state.routes[state.index]?.key;
  return <TabBarView items={items} active={cur} onPress={(k) => { if (k !== cur) navigateToTab(k); }} />;
}

/**
 * Abas do protótipo: Início, Cursos, Hangar, Empresa (colaborador) ou Premium (aluno B2C) e Ajustes.
 * Quem estuda pela empresa não vê o Premium: a empresa já libera a biblioteca.
 */
export default function TabsLayout() {
  const { context } = useSession();
  const inCompany = context?.mode === 'TENANT';
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="planetas" options={{ title: 'Cursos' }} />
      <Tabs.Screen name="hangar" options={{ title: 'Hangar' }} />
      <Tabs.Screen name="empresa" options={{ title: 'Empresa', href: inCompany ? undefined : null }} />
      <Tabs.Screen name="premium" options={{ title: 'Premium', href: inCompany ? null : undefined }} />
      <Tabs.Screen name="ajustes" options={{ title: 'Ajustes' }} />
    </Tabs>
  );
}
