'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { clock, errorMessage, examRules, examSecondsLeft, fmt, isAnswered, soundOf, type AnswerPayload, type ExamResult, type ExamSession, type Trail } from '@folks/shared';
import { useSession } from '@/lib/session';
import { CertificateActions } from '@/components/certificate';
import { QuestionInput, SoundButton } from '@/components/practice-player';
import { QuestionScene } from '@/components/scene';
import { QuestionVisual } from '@/components/question-visual';
import { Button, Card, ErrorBox, Loading, Progress, cx } from '@/components/ui';
import { Back } from '@/components/proto/ui';

type Answers = Record<string, Partial<AnswerPayload>>;
type Running = ExamSession & { startedAt: number };

export default function ProvaPage() {
  const { id } = useParams<{ id: string }>();
  const { api } = useSession();
  const qc = useQueryClient();
  const trail = useQuery({ queryKey: ['trail', id], queryFn: () => api.learning.trail(id), staleTime: 0 });
  const [exam, setExam] = useState<Running | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const e = await api.exams.start(id);
      setResult(null);
      setExam({ ...e, startedAt: Date.now() });
    } catch (e) { setErr(errorMessage(e)); }
    finally { setBusy(false); }
  }
  const refresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: ['trail', id] });
    void qc.invalidateQueries({ queryKey: ['certificates'] });
  }, [qc, id]);

  const back = <Back href={`/estudar/curso/${id}`}>Voltar à trilha</Back>;
  if (trail.isLoading) return <div className="wrap">{back}<Loading /></div>;
  if (trail.error) return <div className="wrap">{back}<ErrorBox error={trail.error} onRetry={() => trail.refetch()} /></div>;
  const t = trail.data!;
  if (!t.exam) return <div className="wrap">{back}<h1 style={{ fontSize: 28 }}>Prova</h1><Card>Este curso não tem prova.</Card></div>;
  return (
    <div className="wrap">
      {back}
      <div><span className="eyebrow">{t.course.title}</span><h1 style={{ fontSize: 28 }}>{t.exam.title}</h1></div>
      <div className="mx-auto w-full max-w-2xl">
        {result ? <Result r={result} t={t} onRetry={start} busy={busy} />
          : exam ? <Run key={exam.attemptId} exam={exam} onDone={(r) => { setExam(null); setResult(r); refresh(); }} onExpired={(m) => { setExam(null); setErr(m); refresh(); }} />
            : t.exam.passed ? <Passed t={t} /> : <Intro t={t} onStart={start} busy={busy} />}
        {err && <p role="alert" className="mt-4 text-sm font-bold text-red">{err}</p>}
      </div>
    </div>
  );
}

function Intro({ t, onStart, busy }: { t: Trail; onStart: () => void; busy: boolean }) {
  const e = t.exam!;
  if (e.state === 'LOCKED') return <Card>{e.lockReason === 'PREMIUM_REQUIRED' ? `A prova faz parte do plano ${t.requiredPlan ?? 'Premium'}.` : 'Conclua todas as etapas da trilha para liberar a prova.'}</Card>;
  if (e.questionSource === 'GENERATED') return <Card>Esta prova ainda não está disponível.</Card>;
  return (
    <Card className="p-6 md:p-8">
      <h2 className="text-xl font-extrabold">Antes de começar</h2>
      <ul className="mt-4 flex flex-col gap-2 text-muted">{examRules(e).map((r) => <li key={r} className="flex gap-2"><span aria-hidden className="text-amber">•</span>{r}</li>)}</ul>
      {t.course.hasCertificate && <p className="mt-4 font-bold">🏆 Aprovado, você recebe o certificado na hora.</p>}
      {e.canAttempt ? <Button className="mt-6" full loading={busy} onClick={onStart}>Começar a prova</Button>
        : <p className="mt-6 rounded-xl bg-amber/10 px-4 py-3 font-bold text-amber">{e.nextAttemptAt ? `Suas tentativas acabaram. A próxima libera em ${fmt.dateTime(e.nextAttemptAt)}.` : 'Sem tentativas no momento.'}</p>}
    </Card>
  );
}

const draftKey = (attemptId: string) => `folks-prova-${attemptId}`;
/** Rascunho das respostas só nesta aba: recarregar a página não perde a prova. */
function loadDraft(attemptId: string): Answers {
  try { return JSON.parse(sessionStorage.getItem(draftKey(attemptId)) ?? '{}') as Answers; } catch { return {}; }
}

function Run({ exam, onDone, onExpired }: { exam: Running; onDone: (r: ExamResult) => void; onExpired: (message: string) => void }) {
  const { api } = useSession();
  const [questions] = useState(() => exam.questions ?? []);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answers>(() => loadDraft(exam.attemptId));
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState(() => examSecondsLeft(exam, exam.startedAt, exam.startedAt));
  const sending = useRef(false);
  useEffect(() => { window.scrollTo(0, 0); }, [i, review]);

  const q = questions[i];
  const done = questions.filter((x) => isAnswered(x, answers[x.id])).length;
  const set = (d: Partial<AnswerPayload>) => setAnswers((s) => {
    const next = { ...s, [q.id]: { ...s[q.id], ...d } };
    try { sessionStorage.setItem(draftKey(exam.attemptId), JSON.stringify(next)); } catch { /* sem armazenamento: segue só na memória */ }
    return next;
  });

  const submit = useCallback(async (timeUp = false) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setErr(null);
    try {
      const payload = questions.filter((x) => isAnswered(x, answers[x.id])).map((x) => ({ ...answers[x.id], questionId: x.id }));
      const r = await api.exams.submit(exam.attemptId, payload);
      sessionStorage.removeItem(draftKey(exam.attemptId));
      onDone(r);
    } catch (e) {
      sending.current = false;
      setBusy(false);
      if (timeUp) onExpired(errorMessage(e)); else setErr(errorMessage(e));
    }
  }, [api, answers, exam.attemptId, onDone, onExpired, questions]);

  useEffect(() => {
    if (!exam.expiresAt) return;
    const tick = setInterval(() => {
      const s = examSecondsLeft(exam, exam.startedAt, Date.now());
      setLeft(s);
      if (s === 0) { clearInterval(tick); void submit(true); }
    }, 1000);
    return () => clearInterval(tick);
  }, [exam, submit]);

  if (!q) return <Card>Esta prova está sem questões. Avise o suporte.</Card>;
  const bar = (
    <div className="mb-5 flex items-center gap-4">
      <Progress value={(done / questions.length) * 100} className="flex-1" />
      <span className="text-sm font-bold text-muted">{done}/{questions.length}</span>
      {left !== null && <span role="timer" className={cx('rounded-full px-3 py-1 text-sm font-extrabold', left <= 60 ? 'bg-red/20 text-red' : 'bg-card-2')}>⏱ {clock(left)}</span>}
    </div>
  );
  if (review) {
    const missing = questions.length - done;
    return (
      <>
        {bar}
        <Card className="p-6 md:p-8">
          <h2 className="text-xl font-extrabold">Enviar a prova?</h2>
          <p className="mt-2 text-muted">{missing ? `Faltam ${missing} ${missing === 1 ? 'questão' : 'questões'} sem resposta. Elas contam como erradas.` : 'Você respondeu tudo. Depois de enviar, não dá para mudar.'}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {questions.map((x, k) => {
              const ok = isAnswered(x, answers[x.id]);
              return <button key={x.id} onClick={() => { setI(k); setReview(false); }} aria-label={`Questão ${k + 1}, ${ok ? 'respondida' : 'sem resposta'}`} className={cx('h-11 w-11 rounded-xl border font-extrabold', ok ? 'border-green/50 bg-green/15 text-green' : 'border-amber/60 bg-amber/10 text-amber')}>{k + 1}</button>;
            })}
          </div>
          {err && <p role="alert" className="mt-4 text-sm font-bold text-red">{err}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="ghost" onClick={() => setReview(false)} disabled={busy}>Voltar às questões</Button>
            <Button onClick={() => void submit()} loading={busy}>Enviar a prova</Button>
          </div>
        </Card>
      </>
    );
  }
  return (
    <>
      {bar}
      <Card className="p-6 md:p-8">
        <div className="text-xs font-extrabold uppercase tracking-wide text-amber">Questão {i + 1} de {questions.length}</div>
        <div className="mt-4"><QuestionScene scene={q.scene} /></div>
        <h2 className="mt-2 text-xl font-extrabold">{q.prompt}</h2>
        <QuestionVisual visual={q.visual} />
        <SoundButton key={`s-${q.id}`} spec={soundOf(q.audio)} />
        <div className="mt-6"><QuestionInput key={q.id} q={q} a={answers[q.id]} set={set} /></div>
      </Card>
      <div className="mt-6 flex justify-between gap-3">
        <Button variant="ghost" onClick={() => setI(i - 1)} disabled={i === 0}>Anterior</Button>
        {i < questions.length - 1 ? <Button onClick={() => setI(i + 1)}>{isAnswered(q, answers[q.id]) ? 'Próxima' : 'Pular'}</Button> : <Button onClick={() => setReview(true)}>Revisar e enviar</Button>}
      </div>
    </>
  );
}

function Result({ r, t, onRetry, busy }: { r: ExamResult; t: Trail; onRetry: () => void; busy: boolean }) {
  const router = useRouter();
  useEffect(() => { window.scrollTo(0, 0); }, [r]);
  const cert = r.certificates;
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-8 text-center">
        <div className="text-6xl" aria-hidden>{r.passed ? '🎉' : '💪'}</div>
        <h2 className="mt-3 text-2xl font-extrabold">{r.passed ? 'Aprovado!' : 'Ainda não foi dessa vez'}</h2>
        <p className={cx('mt-2 text-5xl font-extrabold', r.passed ? 'text-green' : 'text-amber')}>{r.scorePct}%</p>
        <p className="mt-2 text-muted">{r.correct} de {r.total} certas · nota mínima {r.passingScore}%{r.gamification?.xpEarned ? ` · +${r.gamification.xpEarned} XP` : ''}</p>
      </Card>
      {r.passed ? (
        cert?.blockedReason === 'PREMIUM_REQUIRED' ? <PremiumForCertificate />
          : cert?.courseCertificate ? (
            <>
              <CertificateActions code={cert.courseCertificate.code} title={`Certificado: ${t.course.title}`} />
              {cert.planetCertificate && <CertificateActions code={cert.planetCertificate.code} title={`Você fechou o planeta! Certificado: ${t.planet.name}`} />}
            </>
          ) : null
      ) : (
        <Card>
          <p className="font-bold">Faltaram {Math.max(1, r.minCorrect - r.correct)} {r.minCorrect - r.correct === 1 ? 'acerto' : 'acertos'} para passar.</p>
          <p className="mt-1 text-muted">{r.nextAttemptAt ? `A próxima tentativa libera em ${fmt.dateTime(r.nextAttemptAt)}. Que tal rever a trilha até lá?` : r.attemptsLeft === null ? 'Você pode tentar de novo quando quiser.' : `Você ainda tem ${r.attemptsLeft} ${r.attemptsLeft === 1 ? 'tentativa' : 'tentativas'}.`}</p>
          {!r.nextAttemptAt && <Button className="mt-4" loading={busy} onClick={onRetry}>Tentar de novo</Button>}
        </Card>
      )}
      <Button variant="ghost" className="self-center" onClick={() => router.push(`/estudar/curso/${t.course.id}`)}>Voltar à trilha</Button>
    </div>
  );
}

/** Já aprovado: mostra o certificado (ou deixa emitir, para quem passou no grátis e virou Premium depois). */
function Passed({ t }: { t: Trail }) {
  const { api } = useSession();
  const qc = useQueryClient();
  const certs = useQuery({ queryKey: ['certificates'], queryFn: () => api.certificates.mine(), enabled: t.course.hasCertificate });
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const mine = certs.data?.find((c) => c.type === 'COURSE' && c.courseId === t.course.id);
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-8 text-center"><div className="text-6xl" aria-hidden>🏆</div><h2 className="mt-3 text-2xl font-extrabold">Você já foi aprovado</h2><p className="mt-1 text-muted">Sua nota: {t.exam!.bestScorePct}%</p></Card>
      {t.course.hasCertificate && (certs.isLoading ? <Loading /> : certs.error ? <ErrorBox error={certs.error} onRetry={() => certs.refetch()} /> : mine ? <CertificateActions code={mine.code} title={`Certificado: ${t.course.title}`} /> : blocked ? <PremiumForCertificate /> : (
        <Card>
          <p className="text-muted">O seu certificado ainda não foi emitido.</p>
          <Button className="mt-4" loading={busy} onClick={async () => { setBusy(true); try { await api.certificates.claim(t.course.id); await qc.invalidateQueries({ queryKey: ['certificates'] }); } catch (e) { setBlocked(errorMessage(e)); } finally { setBusy(false); } }}>Emitir certificado</Button>
        </Card>
      ))}
    </div>
  );
}

function PremiumForCertificate() {
  return <Card className="border-gold/40"><p className="font-bold">Seu resultado está guardado.</p><p className="mt-1 text-muted">O certificado faz parte do Premium. Ao assinar, volte aqui para emitir.</p><Link href="/estudar/premium" className="mt-3 inline-block font-extrabold text-amber">Conhecer o Premium →</Link></Card>;
}
