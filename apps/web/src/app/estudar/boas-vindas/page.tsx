'use client';

import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DAILY_GOALS, planetName, type AstroMood } from '@folks/shared';
import { useSession } from '@/lib/session';
import { markWelcomeSeen } from '@/lib/welcome';
import { Guide, PlanetArt, cx } from '@/components/proto/ui';

/** welcome() do protótipo: 4 passos (apresentação, nome, meta diária e por onde começar). */
const GOALS: Record<number, [string, string]> = { 20: ['5 min por dia', 'Leve'], 50: ['10 min por dia', 'Regular'], 100: ['15 min por dia', 'Puxado'], 150: ['20 min ou mais', 'Intenso'] };

export default function BoasVindasPage() {
  const { api, user } = useSession();
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.me.get() });
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences() });
  const planets = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [name, setName] = useState('');
  const saveName = useMutation({ mutationFn: (displayName: string) => api.me.update({ displayName }), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['me'] }); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); } });
  const saveGoal = useMutation({ mutationFn: (g: (typeof DAILY_GOALS)[number]) => api.me.updatePreferences({ dailyGoalXp: g }), onSuccess: (p) => { qc.setQueryData(['me', 'preferences'], p); void qc.invalidateQueries({ queryKey: ['catalog', 'home'] }); } });
  const nick = (me.data?.displayName || name).trim();

  function done(to = '/estudar') {
    if (user) markWelcomeSeen(user.id);
    router.replace(to);
  }

  const free = (planets.data?.items ?? []).filter((p) => !p.comingSoon && !p.locked && p.badges.includes('GRATIS')).slice(0, 5);
  const [mood, line]: [AstroMood, string] =
    step === 0 ? ['wave', 'Oi! Eu sou o astronauta da Folks. Vou te acompanhar pelo universo.']
      : step === 1 ? ['idle', 'Como você quer que eu te chame?']
        : step === 2 ? ['idle', `${nick ? `Prazer, ${nick}! ` : ''}Quanto tempo por dia você quer estudar?`]
          : ['celebrate', 'Por onde você quer começar? Todos esses são grátis.'];

  return (
    <div className="wrap welcome">
      <div className="wtop">
        <div className="wdots" aria-label={`Passo ${step + 1} de 4`}>{[0, 1, 2, 3].map((i) => <i key={i} className={cx(i <= step && 'on')} />)}</div>
        {step < 3 && <button className="wskip" onClick={() => done()}>Pular</button>}
      </div>
      <Guide mood={mood} className="wguide">{line}</Guide>
      <div className="wbody">
        {step === 0 && (
          <>
            <h1 className="big" style={{ textAlign: 'center' }}>Aprender um pouco todo dia</h1>
            <p className="sub" style={{ textAlign: 'center' }}>Lições de 3 a 5 minutos, com prática de verdade. Cada planeta é um tema: música, matemática, carreira e muito mais.</p>
            <button className="btn" onClick={() => setStep(1)}>Bora começar</button>
          </>
        )}
        {step === 1 && (
          <>
            <label className="fld"><span>Seu nome ou apelido</span><input className="inp" maxLength={20} placeholder="Ex.: João" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></label>
            <button className="btn" disabled={!name.trim() || saveName.isPending} onClick={async () => { try { await saveName.mutateAsync(name.trim()); } catch { /* segue sem salvar */ } setStep(2); }}>Continuar</button>
            <button className="btn glass" onClick={() => setStep(2)}>Pular</button>
          </>
        )}
        {step === 2 && (
          <>
            <div className="wopts">
              {DAILY_GOALS.map((g) => (
                <button key={g} className={cx('card wopt', prefs.data?.dailyGoalXp === g && 'on')} aria-pressed={prefs.data?.dailyGoalXp === g}
                  onClick={async () => { try { await saveGoal.mutateAsync(g); } catch { /* fica a meta padrão */ } setStep(3); }}>
                  <b>{GOALS[g][0]}</b><small>{GOALS[g][1]} · meta de {g} XP</small>
                </button>
              ))}
            </div>
            <p className="note">Dá pra mudar depois em Ajustes.</p>
          </>
        )}
        {step === 3 && (
          <>
            <div className="wopts">
              {free.map((p) => (
                <button key={p.id} className="card wopt row" onClick={() => done(`/estudar/planeta/${p.slug}`)}>
                  <PlanetArt visual={p.visual} themeColor={p.themeColor} size={56} />
                  <span><b>{planetName(p.name)}</b><small>{p.description}</small></span>
                </button>
              ))}
            </div>
            <button className="btn glass" onClick={() => done()}>Prefiro explorar os planetas</button>
          </>
        )}
      </div>
    </div>
  );
}
