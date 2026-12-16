import { authApi } from '@folks/shared';
import { SERVER_API_URL } from '@/lib/env';
import { errorResponse, sessionResponse } from '@/lib/session-cookie';

/** Senha nova pelo link do e-mail (nova senha ou convite da empresa): a API já devolve a sessão. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (typeof b?.token !== 'string' || b.token.length < 10) return Response.json({ message: 'Link inválido ou expirado. Peça um novo.' }, { status: 400 });
  if (typeof b?.password !== 'string') return Response.json({ message: 'Informe a senha nova.' }, { status: 400 });
  try {
    return sessionResponse(await authApi(SERVER_API_URL).resetPassword({ token: b.token, password: b.password, ...(typeof b.displayName === 'string' && b.displayName.trim() ? { displayName: b.displayName.trim() } : {}) }));
  } catch (e) {
    return errorResponse(e);
  }
}
