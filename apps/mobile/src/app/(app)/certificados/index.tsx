import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { certificateTitle, fmt } from '@folks/shared';
import { useSession } from '@/lib/session';
import { BackLink } from '@/components/back-link';
import { Button, Card, ErrorBox, Loading, Screen, Text } from '@/components/ui';

export default function Certificados() {
  const { api } = useSession();
  const q = useQuery({ queryKey: ['certificates'], queryFn: () => api.certificates.mine() });
  return (
    <Screen>
      <BackLink label="Voltar" fallback="/ajustes" />
      <Text weight="black" size={26} style={{ marginTop: 8, marginBottom: 14 }}>Meus certificados</Text>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data!.length ? (
        <Card style={{ alignItems: 'center', gap: 10, padding: 24 }}>
          <Text size={44}>🏆</Text>
          <Text weight="black" size={17} style={{ textAlign: 'center' }}>Você ainda não tem certificados.</Text>
          <Text tone="muted" style={{ textAlign: 'center' }}>Conclua um curso com certificado e passe na prova para ganhar o primeiro.</Text>
          <Button title="Ver cursos" onPress={() => router.replace('/planetas')} />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {q.data!.map((c) => (
            <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/certificados/${c.code}`)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Text size={34}>{c.type === 'PLANET' ? '🪐' : '🏆'}</Text>
                <View style={{ flex: 1 }}>
                  <Text weight="black" size={16}>{certificateTitle(c)}</Text>
                  <Text tone="muted" size={13}>{fmt.date(c.issuedAt)}{c.scorePct != null ? ` · nota ${c.scorePct}%` : ''}</Text>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}
