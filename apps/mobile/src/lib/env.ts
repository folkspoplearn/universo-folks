/** URL da API (EXPO_PUBLIC_* é embutida no build pelo Expo). */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api';
/** Site público (Termos, Privacidade, Excluir conta). As lojas exigem essas páginas abertas. */
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://universo-folks-web.vercel.app';
