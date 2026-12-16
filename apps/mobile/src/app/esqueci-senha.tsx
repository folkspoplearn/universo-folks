import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { LEGAL_INFO, errorMessage, isEmailOk } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Astronaut } from '@/components/space/astronaut';
import { Field } from '@/components/fields';
import { Button, Card, Screen, Text } from '@/components/ui';

/** Pede o link de nova senha. A senha é criada na página da web que o e-mail abre; depois é só entrar no app. */
export default function EsqueciSenha() {
  const { forgotPassword } = useSession();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/entrar'));

  async function submit() {
    if (!isEmailOk(email)) { setError('Confira o e-mail.'); return; }
    setBusy(true);
    setError(null);
    try { await forgotPassword(email); setSentTo(email.trim()); }
    catch (e) { setError(errorMessage(e)); }
    setBusy(false);
  }

  return (
    <Screen refresh={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Voltar para o login" hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <Text tone="muted" weight="bold">‹ Voltar</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, marginBottom: 14 }}>
          <Astronaut mood="idle" width={86} />
          <View style={{ flex: 1 }}>
            <Text weight="black" size={24}>Esqueci minha senha</Text>
            <Text tone="muted" style={{ marginTop: 2 }}>Enviamos um link para você criar uma senha nova.</Text>
          </View>
        </View>
        <Card style={{ gap: 14 }}>
          {sentTo ? (
            <>
              <Text weight="black" size={18}>Confira o seu e-mail</Text>
              <Text tone="muted">Se <Text weight="bold">{sentTo}</Text> tiver uma conta, o link chega em alguns minutos. Ele vale por 1 hora. Depois de criar a senha, volte aqui e entre.</Text>
              <Text tone="dim" size={13}>Não chegou? Veja a caixa de spam ou escreva para {LEGAL_INFO.supportEmail}.</Text>
              <Button title="Voltar para entrar" onPress={back} />
              <Button title="Usar outro e-mail ou enviar de novo" variant="ghost" onPress={() => setSentTo(null)} />
            </>
          ) : (
            <>
              <Field label="E-mail da conta" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" onSubmitEditing={submit} />
              {error && <Text tone="red" weight="bold" accessibilityRole="alert">{error}</Text>}
              <Button title="Enviar link" onPress={submit} loading={busy} disabled={!email} />
            </>
          )}
        </Card>
      </KeyboardAvoidingView>
    </Screen>
  );
}
