import { authApi, type RegisterInput } from '@folks/shared';
import { SERVER_API_URL } from '@/lib/env';
import { errorResponse, sessionResponse } from '@/lib/session-cookie';

/** Cadastro: a API valida os campos (idade, senha, aceite) e já devolve a sessão. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Partial<RegisterInput>;
  if (![b.name, b.email, b.password, b.birthDate].every((v) => typeof v === 'string' && v)) {
    return Response.json({ message: 'Preencha nome, e-mail, data de nascimento e senha.' }, { status: 400 });
  }
  try {
    return sessionResponse(await authApi(SERVER_API_URL).register({
      name: b.name!.trim(), email: b.email!.trim(), password: b.password!, birthDate: b.birthDate!,
      companyCode: b.companyCode, acceptedTermsVersion: b.acceptedTermsVersion, acceptedPrivacyVersion: b.acceptedPrivacyVersion, guardianConsent: b.guardianConsent,
    }));
  } catch (e) {
    return errorResponse(e);
  }
}
