import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { clock, colors, errorMessage, examRules, examSecondsLeft, fmt, isAnswered, radius, soundOf, type AnswerPayload, type ExamResult, type ExamSession, type Trail } from '@folks/shared';
import { useSession } from '@/lib/session';
import { BackLink } from '@/components/back-link';
import { QuestionInput } from '@/components/practice-player';
import { QuestionScene } from '@/components/scene';
import { QuestionSound } from '@/components/sound/question-sound';
import { QuestionVisual } from '@/components/question-visual';
import { Astronaut } from '@/components/space/astronaut';
import { Button, Card, ErrorBox, Loading, Progress, Screen, Text, useScrollTop } from '@/components/ui';

type Answers = Record<string, Partial<AnswerPayload>>;
type Running = ExamSession & { startedAt: number };

/** Prova final do curso (mesmas regras da web): instruções, uma questão por vez, revisão, nota e certificado. */
export default function Prova() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useSession();
  const qc = useQueryClient();
  const trail = useQuery({ queryKey: ['trail', id], queryFn: () => api.learning.trail(id), staleTime: 0 });
  const [exam, setExam] = useState<Running | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const t = trail.data;

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const e = await api.exams.start(id);
      setResult(null);
      setExam({ ...e, startedAt: Date.now() });
    } catch (e) { setErr(errorMessage(e)); }
    setBusy(false);
  }
  const refresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: ['trail', id] });
    void qc.invalidateQueries({ queryKey: ['certificates'] });
  }, [qc, id]);

  return (
    <Screen refresh={false}>
      <BackLink label="Voltar à trilha" fallback={`/curso/${id}`} />
      {trail.isLoading ? <Loading /> : trail.error ? <ErrorBox error={trail.error} onRetry={() => trail.refetch()} /> : t && (
        <View style={{ marginTop: 6, gap: 14 }}>
          <View><Text tone="amber" weight="black" size={11} style={{ letterSpacing: 1 }}>{t.course.title.toUpperCase()}</Text><Text weight="black" size={25}>{t.exam?.title ?? 'Prova'}</Text></View>
          {!t.exam ? <Card><Text tone="muted">Este curso não tem prova.</Text></Card>
            : result ? <Result r={result} t={t} onRetry={start} busy={busy} />
              : exam ? <Run key={exam.attemptId} exam={exam} onDone={(r) => { setExam(null); setResult(r); refresh(); }} onExpired={(m) => { setExam(null); setErr(m); refresh(); }} />
                : t.exam.passed ? <Passed t={t} /> : <Intro t={t} onStart={start} busy={busy} />}
          {err && <Text tone="red" weight="bold" accessibilityRole="alert">{err}</Text>}
        </View>
      )}
    </Screen>
  );
}

function Intro({ t, onStart, busy }: { t: Trail; onStart: () => void; busy: boolean }) {
  const e = t.exam!;
  if (e.state === 'LOCKED') return <Card><Text tone="muted">{e.lockReason === 'PREMIUM_REQUIRED' ? `A prova faz parte do plano ${t.requiredPlan ?? 'Premium'}.` : 'Conclua todas as etapas da trilha para liberar a prova.'}</Text></Card>;
  if (e.questionSource === 'GENERATED') return <Card><Text tone="muted">Esta prova ainda não está disponível.</Text></Card>;
  return (
    <Card style={{ gap: 10, padding: 20 }}>
      <Text weight="black" size={19}>Antes de começar</Text>
      {examRules(e).map((r) => <Text key={r} tone="muted"><Text tone="amber" weight="black">•  </Text>{r}</Text>)}
      {t.course.hasCertificate && <Text weight="bold" style={{ marginTop: 4 }}>🏆 Aprovado, você recebe o certificado na hora.</Text>}
      {e.canAttempt ? <Button title="Começar a prova" onPress={onStart} loading={busy} style={{ marginTop: 8 }} />
        : <Text tone="amber" weight="bold">{e.nextAttemptAt ? `Suas tentativas acabaram. A próxima libera em ${fmt.dateTime(e.nextAttemptAt)}.` : 'Sem tentativas no momento.'}</Text>}
    </Card>
  );
}

function Run({ exam, onDone, onExpired }: { exam: Running; onDone: (r: ExamResult) => void; onExpired: (message: string) => void }) {
  const { api } = useSession();
  const [questions] = useState(() => exam.questions ?? []);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState(() => examSecondsLeft(exam, exam.startedAt, exam.startedAt));
  const sending = useRef(false);
  useScrollTop(review ? 'revisao' : i);

  const q = questions[i];
  const done = questions.filter((x) => isAnswered(x, answers[x.id])).length;
  const set = (d: Partial<AnswerPayload>) => setAnswers((s) => ({ ...s, [q.id]: { ...s[q.id], ...d } }));

  const submit = useCallback(async (timeUp = false) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setErr(null);
    try {
      onDone(await api.exams.submit(exam.attemptId, questions.filter((x) => isAnswered(x, answers[x.id])).map((x) => ({ ...answers[x.id], questionId: x.id }))));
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

  if (!q) return <Card><Text tone="muted">Esta prova está sem questões. Avise o suporte.</Text></Card>;
  const missing = questions.length - done;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}><Progress value={(done / questions.length) * 100} /></View>
        <Text tone="muted" weight="bold" size={13}>{done}/{questions.length}</Text>
        {left !== null && <Text weight="black" size={14} tone={left <= 60 ? 'red' : undefined} accessibilityRole="timer">⏱ {clock(left)}</Text>}
      </View>
      {review ? (
        <Card style={{ gap: 12, padding: 20 }}>
          <Text weight="black" size={19}>Enviar a prova?</Text>
          <Text tone="muted">{missing ? `Faltam ${missing} ${missing === 1 ? 'questão' : 'questões'} sem resposta. Elas contam como erradas.` : 'Você respondeu tudo. Depois de enviar, não dá para mudar.'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {questions.map((x, k) => {
              const ok = isAnswered(x, answers[x.id]);
              const c = ok ? colors.green : colors.amber;
              return (
                <Pressable key={x.id} onPress={() => { setI(k); setReview(false); }} accessibilityRole="button" accessibilityLabel={`Questão ${k + 1}, ${ok ? 'respondida' : 'sem resposta'}`}
                  style={{ width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: c, backgroundColor: `${c}22`, alignItems: 'center', justifyContent: 'center' }}><Text weight="black" style={{ color: c }}>{k + 1}</Text></Pressable>
              );
            })}
          </View>
          {err && <Text tone="red" weight="bold" accessibilityRole="alert">{err}</Text>}
          <Button title="Enviar a prova" onPress={() => void submit()} loading={busy} />
          <Button title="Voltar às questões" variant="ghost" onPress={() => setReview(false)} disabled={busy} />
        </Card>
      ) : (
        <>
          <Card style={{ padding: 20 }}>
            <Text tone="amber" weight="black" size={11} style={{ letterSpacing: 0.6 }}>QUESTÃO {i + 1} DE {questions.length}</Text>
            <QuestionScene scene={q.scene} />
            <Text weight="black" size={19} style={{ marginTop: 6 }}>{q.prompt}</Text>
            <QuestionVisual visual={q.visual} />
            <QuestionSound key={`s-${q.id}`} spec={soundOf(q.audio)} />
            <View style={{ marginTop: 18 }}><QuestionInput key={q.id} q={q} a={answers[q.id]} set={set} /></View>
          </Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Anterior" variant="ghost" onPress={() => setI(i - 1)} disabled={i === 0} /></View>
            <View style={{ flex: 2 }}>{i < questions.length - 1 ? <Button title={isAnswered(q, answers[q.id]) ? 'Próxima' : 'Pular'} onPress={() => setI(i + 1)} /> : <Button title="Revisar e enviar" onPress={() => setReview(true)} />}</View>
          </View>
        </>
      )}
    </View>
  );
}

function Result({ r, t, onRetry, busy }: { r: ExamResult; t: Trail; onRetry: () => void; busy: boolean }) {
  useScrollTop(r);
  const cert = r.certificates;
  const lack = Math.max(1, r.minCorrect - r.correct);
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ alignItems: 'center', gap: 4, padding: 24 }}>
        <Astronaut mood={r.passed ? 'celebrate' : 'wave'} look={t.planet.visual?.look} width={120} />
        <Text weight="black" size={24}>{r.passed ? 'Aprovado!' : 'Ainda não foi dessa vez'}</Text>
        <Text weight="black" size={46} tone={r.passed ? 'green' : 'amber'}>{r.scorePct}%</Text>
        <Text tone="muted" style={{ textAlign: 'center' }}>{r.correct} de {r.total} certas · nota mínima {r.passingScore}%{r.gamification?.xpEarned ? ` · +${r.gamification.xpEarned} XP` : ''}</Text>
      </Card>
      {r.passed ? (
        cert?.blockedReason === 'PREMIUM_REQUIRED' ? <PremiumForCertificate /> : cert?.courseCertificate ? (
          <>
            <CertificateCard code={cert.courseCertificate.code} title={`Certificado: ${t.course.title}`} />
            {cert.planetCertificate && <CertificateCard code={cert.planetCertificate.code} title={`Você fechou o planeta! Certificado: ${t.planet.name}`} />}
          </>
        ) : null
      ) : (
        <Card style={{ gap: 8 }}>
          <Text weight="bold">Faltaram {lack} {lack === 1 ? 'acerto' : 'acertos'} para passar.</Text>
          <Text tone="muted">{r.nextAttemptAt ? `A próxima tentativa libera em ${fmt.dateTime(r.nextAttemptAt)}. Que tal rever a trilha até lá?` : r.attemptsLeft === null ? 'Você pode tentar de novo quando quiser.' : `Você ainda tem ${r.attemptsLeft} ${r.attemptsLeft === 1 ? 'tentativa' : 'tentativas'}.`}</Text>
          {!r.nextAttemptAt && <Button title="Tentar de novo" onPress={onRetry} loading={busy} />}
        </Card>
      )}
      <Button title="Voltar à trilha" variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace(`/curso/${t.course.id}`))} />
    </View>
  );
}

/** Já aprovado: mostra o certificado (ou deixa emitir, para quem passou no grátis e virou Premium depois). */
function Passed({ t }: { t: Trail }) {
  const { api } = useSession();
  const qc = useQueryClient();
  const certs = useQuery({ queryKey: ['certificates'], queryFn: () => api.certificates.mine(), enabled: t.course.hasCertificate });
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const mine = certs.data?.find((c) => c.type === 'COURSE' && c.courseId === t.course.id);
  async function claim() {
    setBusy(true);
    try { await api.certificates.claim(t.course.id); await qc.invalidateQueries({ queryKey: ['certificates'] }); } catch { setBlocked(true); }
    setBusy(false);
  }
  return (
    <View style={{ gap: 12 }}>
      <Card style={{ alignItems: 'center', gap: 4, padding: 24 }}><Astronaut mood="celebrate" look={t.planet.visual?.look} width={110} /><Text weight="black" size={21}>Você já foi aprovado</Text><Text tone="muted">Sua nota: {t.exam!.bestScorePct}%</Text></Card>
      {t.course.hasCertificate && (certs.isLoading ? <Loading /> : certs.error ? <ErrorBox error={certs.error} onRetry={() => certs.refetch()} /> : mine ? <CertificateCard code={mine.code} title={`Certificado: ${t.course.title}`} /> : blocked ? <PremiumForCertificate /> : (
        <Card style={{ gap: 10 }}><Text tone="muted">O seu certificado ainda não foi emitido.</Text><Button title="Emitir certificado" onPress={claim} loading={busy} /></Card>
      ))}
    </View>
  );
}

function CertificateCard({ code, title }: { code: string; title: string }) {
  return (
    <Card style={{ gap: 10, borderColor: `${colors.amber}80` }}>
      <Text weight="black" size={16}>🏆 {title}</Text>
      <Text tone="dim" size={13}>Código {code}</Text>
      <Button title="Ver e baixar" onPress={() => router.push(`/certificados/${code}`)} />
    </Card>
  );
}
function PremiumForCertificate() {
  return <Card style={{ gap: 6 }}><Text weight="black">Seu resultado está guardado.</Text><Text tone="muted">O certificado faz parte do Premium. Ao assinar, volte aqui para emitir.</Text><Button title="Conhecer o Premium" variant="ghost" onPress={() => router.push('/premium')} /></Card>;
}
