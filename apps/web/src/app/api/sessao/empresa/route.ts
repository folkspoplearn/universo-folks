import { authApi } from '@folks/shared';
import { SERVER_API_URL } from '@/lib/env';
import { errorResponse, sessionResponse } from '@/lib/session-cookie';

/** Entrar numa empresa pelo código: a API troca o perfil ativo e devolve a sessão nova. */
export async function POST(req: Request) {
  const auth = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!auth) return Response.json({ message: 'Entre na sua conta.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (typeof b?.code !== 'string' || b.code.trim().length < 4) return Response.json({ message: 'Digite o código da empresa.' }, { status: 400 });
  try {
    return sessionResponse(await authApi(SERVER_API_URL).joinCompany(auth, b.code.trim().toUpperCase()));
  } catch (e) {
    return errorResponse(e);
  }
}
