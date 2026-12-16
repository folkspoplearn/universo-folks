import type { PublicQuestion } from './questions';

/** Prova em andamento (POST /learning/courses/:id/exam/start). */
export interface ExamSession {
  attemptId: string;
  title: string;
  instructions?: string | null;
  passingScore: number;
  expiresAt: string | null;
  serverTime: string;
  questionSource: 'BANK' | 'GENERATED';
  questions?: PublicQuestion[];
}
export interface IssuedCertificates { courseCertificate?: { id: string; code: string }; planetCertificate?: { id: string; code: string }; blockedReason?: 'PREMIUM_REQUIRED' }
/** Resultado: nota e tentativas, sem dizer quais questões estavam certas (a prova pode ser refeita). */
export interface ExamResult {
  scorePct: number; passingScore: number; minCorrect: number; passed: boolean; correct: number; total: number;
  attemptsLeft: number | null; nextAttemptAt: string | null;
  gamification?: { xpEarned?: number } | null;
  certificates?: IssuedCertificates | null;
  badge?: unknown;
}

interface CertificateData { studentName?: string; courseTitle?: string; planetName?: string; tenantName?: string | null; courses?: string[]; scorePct?: number }
export interface Certificate { id: string; code: string; type: 'COURSE' | 'PLANET'; issuedAt: string; scorePct?: number | null; courseId?: string | null; planetId?: string | null; data: CertificateData }
export interface CertificateCheck { valid: boolean; code: string; type: 'COURSE' | 'PLANET'; issuedAt: string; revokedAt?: string | null; data: CertificateData }

export const certificateTitle = (c: Pick<Certificate, 'type' | 'data'>) => (c.type === 'PLANET' ? `Planeta ${c.data.planetName ?? ''}`.trim() : c.data.courseTitle ?? 'Curso');
export const certificatePath = (code: string) => `/certificado/${code}`;

/** Regras da prova, em frases curtas, para mostrar antes de começar. */
export function examRules(e: { questionCount: number; passingScore: number; timeLimitMinutes?: number | null; attemptsLeft: number | null }): string[] {
  const need = Math.ceil((e.questionCount * e.passingScore) / 100);
  return [
    `${e.questionCount} questões. Para passar, acerte pelo menos ${need} (${e.passingScore}%).`,
    e.timeLimitMinutes ? `Você tem ${e.timeLimitMinutes} minutos. O tempo continua contando se você sair.` : 'Sem limite de tempo.',
    e.attemptsLeft === null ? 'Tentativas sem limite.' : e.attemptsLeft > 0 ? `Você tem ${e.attemptsLeft} ${e.attemptsLeft === 1 ? 'tentativa' : 'tentativas'}.` : 'Esta é uma tentativa extra.',
    'Dá para voltar e mudar as respostas antes de enviar.',
  ];
}

/** Segundos que faltam, pela hora do servidor; null = sem tempo. `startedAt` é o Date.now() do aparelho ao receber a prova. */
export function examSecondsLeft(s: Pick<ExamSession, 'expiresAt' | 'serverTime'>, startedAt: number, now: number): number | null {
  if (!s.expiresAt) return null;
  const total = new Date(s.expiresAt).getTime() - new Date(s.serverTime).getTime();
  return Math.max(0, Math.round((total - (now - startedAt)) / 1000));
}
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** Certificado (A4 paisagem) dimensionado para caber na tela do celular. */
export const CERTIFICATE_SIZE = { width: 1123, height: 794 };
export const fitCertificate = (html: string) => html.replace(/<head>/i, `<head><meta name="viewport" content="width=${CERTIFICATE_SIZE.width}">`);
