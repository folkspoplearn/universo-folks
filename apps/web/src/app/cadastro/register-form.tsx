'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LEGAL_PATHS, PASSWORD_HINT, PRIVACY_VERSION, TERMS_VERSION, errorMessage, isEmailOk, needsGuardian, newPasswordProblem } from '@folks/shared';
import { useSession } from '@/lib/session';
import { AuthCard, FormError } from '@/components/auth-card';
import { FormInput, PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui';

/** Cadastro gratuito pela web: mesmas regras do app (plano Básico; com código, entra na empresa). */
export function RegisterForm() {
  const { register } = useSession();
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', birth: '', password: '', again: '', code: '' });
  const [withCode, setWithCode] = useState(false);
  const [terms, setTerms] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const today = new Date().toISOString().slice(0, 10);
  const birthOk = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(f.birth) && f.birth <= today;
  const child = birthOk && needsGuardian(f.birth);

  function problem(): string | null {
    if (f.name.trim().length < 2) return 'Diga o seu nome (pelo menos 2 letras).';
    if (!isEmailOk(f.email)) return 'Confira o e-mail.';
    if (!birthOk) return 'Confira a data de nascimento.';
    const p = newPasswordProblem(f.password, f.again);
    if (p) return p;
    if (withCode && f.code.trim().length < 4) return 'Digite o código da empresa ou desmarque a opção.';
    if (child && !guardian) return 'Para menores de 12 anos, um dos pais ou responsável precisa autorizar o cadastro.';
    if (!terms) return 'Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.';
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = problem();
    if (p) return setError(p);
    setBusy(true);
    setError(null);
    try {
      await register({
        name: f.name.trim(), email: f.email.trim(), password: f.password, birthDate: f.birth,
        ...(withCode ? { companyCode: f.code.trim().toUpperCase() } : {}),
        acceptedTermsVersion: TERMS_VERSION, acceptedPrivacyVersion: PRIVACY_VERSION,
        ...(child ? { guardianConsent: guardian } : {}),
      });
      router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const check = (checked: boolean, onChange: (v: boolean) => void, children: React.ReactNode) => (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-amber" />
      <span>{children}</span>
    </label>
  );
  return (
    <AuthCard title="Criar conta" subtitle="É grátis. Depois, se quiser, você vira Premium."
      footer={<>Já tem conta? <Link href="/entrar" className="font-extrabold text-amber">Entrar</Link></>}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <FormInput label="Nome" autoComplete="name" maxLength={60} value={f.name} onChange={set('name')} />
        <FormInput label="E-mail" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
        <FormInput label="Data de nascimento" type="date" autoComplete="bday" min="1900-01-01" max={today} value={f.birth} onChange={set('birth')} hint="Usamos para adequar a plataforma à sua idade." />
        <PasswordInput label="Senha" autoComplete="new-password" value={f.password} onChange={set('password')} hint={PASSWORD_HINT} />
        <PasswordInput label="Repita a senha" autoComplete="new-password" value={f.again} onChange={set('again')} />
        {check(withCode, setWithCode, 'Tenho um código da minha empresa')}
        {withCode && <FormInput label="Código da empresa" autoCapitalize="characters" placeholder="Ex.: ORBITA-2026" value={f.code} onChange={(v) => set('code')(v.toUpperCase())} />}
        {child && check(guardian, setGuardian, 'Sou pai, mãe ou responsável e autorizo o cadastro desta criança.')}
        {check(terms, setTerms, <>Li e aceito os <Link href={LEGAL_PATHS.terms} target="_blank" className="font-bold text-amber">Termos de Uso</Link> e a <Link href={LEGAL_PATHS.privacy} target="_blank" className="font-bold text-amber">Política de Privacidade</Link>.</>)}
        {error && <FormError>{error}</FormError>}
        <Button type="submit" full loading={busy}>Criar conta grátis</Button>
      </form>
    </AuthCard>
  );
}
