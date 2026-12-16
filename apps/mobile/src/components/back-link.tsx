import { router, type Href } from 'expo-router';
import { Pressable } from 'react-native';
import { Text } from './ui';

/** "‹ Voltar": volta na pilha ou, aberto direto pelo link, vai para a tela indicada. */
export function BackLink({ label, fallback }: { label: string; fallback: Href }) {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))} accessibilityRole="button" accessibilityLabel={label} hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
      <Text tone="muted" weight="bold">‹ {label}</Text>
    </Pressable>
  );
}
