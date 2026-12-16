'use client';

import { useId, useState } from 'react';
import { cx } from './ui';

/** Campo de senha com o botão de mostrar/ocultar (olho). TODO campo de senha da web usa este. */
export function PasswordInput({ label, value, onChange, hint, autoComplete = 'current-password', required, autoFocus }: {
  label: string; value: string; onChange: (v: string) => void; hint?: React.ReactNode;
  autoComplete?: 'current-password' | 'new-password'; required?: boolean; autoFocus?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-muted">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          required={required} autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined}
          className={cx(formInputCls, 'w-full pr-12')} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} title={show ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute inset-y-0 right-1 my-auto grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-amber">
          <EyeIcon open={show} />
        </button>
      </div>
      {hint && <span id={`${id}-hint`} className="text-xs text-dim">{hint}</span>}
    </div>
  );
}

export const formInputCls = 'rounded-xl border border-line bg-bg-2 px-4 py-3 text-ink outline-none focus:border-amber disabled:opacity-60';

/** Campo de texto dos formulários de conta (mesmo visual do campo de senha). */
export function FormInput({ label, hint, value, onChange, ...p }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { label: string; hint?: React.ReactNode; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-muted">{label}</label>
      <input {...p} id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cx(formInputCls, 'w-full')} />
      {hint && <span className="text-xs text-dim">{hint}</span>}
    </div>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M4 4l16 16" />}
    </svg>
  );
}
