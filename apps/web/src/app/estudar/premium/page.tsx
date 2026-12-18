'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage, fmt, maskDocument, type MySubscription, type PublicTier, type PublicTierPrice } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Astro, Hud, Icon, Raw, SecHead, cx } from '@/components/proto/ui';
import { nodeIconSvg, type ProtoIcon } from '@folks/shared';

const PER: Record<string, string> = { MONTHLY: 'por mês', QUARTERLY: 'por trimestre', YEARLY: 'por ano', ONE_TIME: 'pagamento único' };
const CYCLE: Record<string, string> = { MONTHLY: 'Mensal', QUARTERLY: 'Trimestral', YEARLY: 'Anual', ONE_TIME: 'Único' };
const ACTIVE = ['ACTIVE', 'TRIALING', 'PAST_DUE'];
const invoiceKey = (id: string) => `folks.checkout.${id}`;
const LINK = { color: 'var(--dim)', fontWeight: 700, fontSize: 14, textDecoration: 'underline' } as const;
const BENEFITS: [string, string, string][] = [
  ['tabPrem', 'Biblioteca com certificado.', 'Comunicação, Liderança, Feedback e mais, com certificado.'],
  ['tabHome', 'Galáxias completas.', 'Todas as unidades e o desafio final dos cursos das galáxias do seu plano.'],
  ['inf', 'Prática infinita sem limite.', 'Em todos os cursos, sem esperar o dia seguinte.'],
  ['tabHangar', 'Hangar completo.', 'As roupas e acessórios exclusivos do astronauta.'],
  ['gem', 'Sem anúncios.', 'Estude sem interrupção.'],
];

/**
 * Premium do aluno individual na web: planos por galáxia (menu Planos do MASTER) pagos pelo Asaas
 * (Pix, cartão ou boleto na fatura). Mesmo fluxo do PWA (ADR 0019).
 */
export default function PremiumPage() {
  const { api, context } = useSession();
  const qc = useQueryClient();
  const tiers = useQuery({ queryKey: ['billing', 'tiers'], queryFn: () => api.billing.tiers() });
  const ent = useQuery({ queryKey: ['me', 'entitlements'], queryFn: () => api.me.entitlements() });
  const subs = useQuery({ queryKey: ['billing', 'mine'], queryFn: () => api.billing.mySubscriptions() });
  const [msg, setMsg] = useState<{ at: string; text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [openTier, setOpenTier] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [doc, setDoc] = useState('');
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });

  const mine = subs.data ?? [];
  const pending = mine.find((x) => x.provider === 'ASAAS' && x.status === 'PENDING') ?? null;
  const active = mine.find((x) => ACTIVE.includes(x.status) && new Date(x.currentPeriodEnd) > new Date()) ?? null;

  async function afterChange() {
    await Promise.all([ent.refetch(), subs.refetch(), qc.invalidateQueries({ queryKey: ['trail'] }), qc.invalidateQueries({ queryKey: ['catalog'] })]);
  }

  // pagamento pendente: confere sozinho a cada 15 s (até 10 min)
  useEffect(() => {
    if (!pending) return;
    let n = 0;
    const t = setInterval(async () => {
      if (++n > 40) return clearInterval(t);
      try {
        const r = await api.billing.refresh(pending.id);
        if (r.active) { clearInterval(t); setMsg({ at: 'sub', text: `Pagamento confirmado! ${r.plan.name} liberado. 🎉`, ok: true }); await afterChange(); }
      } catch { /* tenta de novo */ }
    }, 15_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending?.id]);

  if (context && context.mode !== 'B2C') {
    return <div className="wrap"><SecHead title="Premium" /><div className="card notice"><p>O Premium é para o aluno individual. Pela empresa, o acesso aos cursos é definido pelo seu administrador.</p></div></div>;
  }
  if (tiers.isLoading || ent.isLoading || subs.isLoading) return <div className="wrap"><Loading /></div>;
  if (tiers.error) return <div className="wrap"><ErrorBox error={tiers.error} onRetry={() => tiers.refetch()} /></div>;
  const list = tiers.data ?? [];
  const e = ent.data;
  const current = e?.plan?.code ?? (e?.premium ? null : list.find((t) => t.isDefault)?.code ?? null);
  const currentName = e?.plan?.name ?? (e?.premium ? 'Premium' : list.find((t) => t.isDefault)?.name ?? 'Básico');
  const currentOrder = list.find((t) => t.code === current)?.sortOrder ?? 0;
  const invoice = pending ? (typeof window !== 'undefined' ? window.localStorage.getItem(invoiceKey(pending.id)) : null) : null;

  async function checkout(tier: PublicTier, price: PublicTierPrice) {
    setMsg(null);
    const digits = doc.replace(/\D/g, '');
    if (digits.length !== 11 && digits.length !== 14) return setMsg({ at: tier.code, text: 'Informe o CPF (11 números) ou CNPJ (14 números).' });
    setBusy(tier.code);
    try {
      const r = await api.billing.checkout({ planId: price.id, cpfCnpj: digits });
      setOpenTier(null);
      setDoc('');
      await subs.refetch();
      if (r.checkoutUrl) {
        window.localStorage.setItem(invoiceKey(r.subscriptionId), r.checkoutUrl);
        // mesma aba: janela nova depois de esperar a API é bloqueada pelo Safari; ao voltar, o cartão
        // "Pagamento pendente" confere sozinho e libera o plano
        window.location.assign(r.checkoutUrl);
      } else setMsg({ at: 'sub', text: 'Cobrança criada. A fatura chega no seu e-mail.' });
    } catch (err) { setMsg({ at: tier.code, text: errorMessage(err) }); }
    finally { setBusy(null); }
  }

  async function checkPaid(s: MySubscription) {
    setMsg(null);
    setBusy('refresh');
    try {
      const r = await api.billing.refresh(s.id);
      if (r.active) { setMsg({ at: 'sub', text: `Pagamento confirmado! ${r.plan.name} liberado. 🎉`, ok: true }); await afterChange(); }
      else setMsg({ at: 'sub', text: 'Ainda não recebemos a confirmação. Pix e cartão confirmam em poucos minutos; boleto, em até 3 dias úteis.' });
    } catch (err) { setMsg({ at: 'sub', text: errorMessage(err) }); }
    finally { setBusy(null); }
  }

  async function cancel(s: MySubscription, question: string) {
    if (!window.confirm(question)) return;
    setMsg(null);
    setBusy('cancel');
    try {
      await api.billing.cancel(s.id);
      setMsg({ at: 'sub', text: s.status === 'PENDING' ? 'Cobrança cancelada.' : `Assinatura cancelada. Você continua com o ${s.plan.tier?.name ?? s.plan.name} até ${fmt.date(s.currentPeriodEnd)}.`, ok: true });
      await afterChange();
    } catch (err) { setMsg({ at: 'sub', text: errorMessage(err) }); }
    finally { setBusy(null); }
  }

  const gem = (n: string) => (n === 'inf' ? <Raw html={nodeIconSvg('inf')} style={{ display: 'contents' }} /> : <Icon name={n as ProtoIcon} />);
  return (
    <div className="wrap">
      <Hud streak={home.data?.progress.streakDays ?? 0} xp={home.data?.progress.totalXp ?? 0} premium={home.data?.premium} />
      <div className="prem-hero">
        <Astro mood="celebrate" />
        <span className="eyebrow" style={{ color: '#ffe08a' }}>Folks Premium</span>
        <h1 className="big">Explore o universo inteiro</h1>
        <p style={{ fontWeight: 600, opacity: 0.92 }}>Tudo que é grátis continua grátis. O Premium abre o resto.</p>
      </div>
      <div className="card ben">
        {BENEFITS.map(([n, b, t]) => <div key={b}><i>{gem(n)}</i><span><b>{b}</b> {t}</span></div>)}
      </div>

      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, borderColor: 'rgba(255,176,32,.35)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 26 }} aria-hidden>{e?.premium ? '👑' : '🌱'}</span>
          <div style={{ flex: 1 }}>
            <div className="count" style={{ letterSpacing: '.08em' }}>SEU PLANO</div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{currentName}{active ? ` · ${CYCLE[active.plan.interval] ?? ''}` : ''}</div>
            {active ? (
              <div className="sub" style={{ fontSize: 13 }}>
                {active.cancelAtPeriodEnd ? `Cancelada: vale até ${fmt.date(active.currentPeriodEnd)}` : active.status === 'PAST_DUE' ? 'Pagamento em atraso: pague a fatura para não perder o acesso' : `Renova em ${fmt.date(active.currentPeriodEnd)}`}
              </div>
            ) : e?.premiumUntil ? <div className="sub" style={{ fontSize: 13 }}>Válido até {fmt.date(e.premiumUntil)}</div> : null}
          </div>
          {active && active.provider === 'ASAAS' && !active.cancelAtPeriodEnd && (
            <button className="skip" style={LINK} disabled={busy === 'cancel'} onClick={() => cancel(active, `Cancelar a assinatura? Você continua com o Premium até ${fmt.date(active.currentPeriodEnd)} e não será cobrado de novo.`)}>Cancelar assinatura</button>
          )}
        </div>
      </div>

      {pending && (
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10, borderColor: 'rgba(255,176,32,.6)', background: 'rgba(255,176,32,.06)' }}>
          <b style={{ fontSize: 16 }}>⏳ Pagamento pendente · {pending.plan.name}</b>
          <p className="sub" style={{ fontSize: 14 }}>{fmt.money(pending.plan.priceCents, pending.plan.currency)} {PER[pending.plan.interval] ?? ''}. Assim que o Asaas confirmar, o plano é liberado sozinho.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {invoice && <button className="btn" onClick={() => window.open(invoice, '_blank', 'noopener')}>Abrir a fatura</button>}
            <button className="btn glass" disabled={busy === 'refresh'} onClick={() => checkPaid(pending)}>{busy === 'refresh' ? 'Conferindo…' : 'Já paguei'}</button>
            <button className="skip" style={{ ...LINK, textDecoration: 'none', alignSelf: 'center' }} onClick={() => cancel(pending, 'Cancelar esta cobrança?')}>Cancelar</button>
          </div>
        </div>
      )}
      {msg?.at === 'sub' && <p role="alert" style={{ fontWeight: 800, color: msg.ok ? 'var(--green)' : 'var(--amber)' }}>{msg.text}</p>}

      <SecHead title="Planos" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: -8 }}>
        {list.map((t) => {
          const isCurrent = t.code === current;
          const prices = t.plans.filter((p) => p.priceCents > 0);
          const best = prices.find((p) => p.interval === 'YEARLY') ?? prices[0];
          const chosen = prices.find((p) => p.id === picked[t.code]) ?? best;
          const lower = !t.isDefault && !isCurrent && t.sortOrder < currentOrder;
          const action = isCurrent ? null : active && t.sortOrder > currentOrder ? `Mudar para ${t.name}` : `Assinar ${t.name}`;
          return (
            <div key={t.code} className="card" style={{ padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 10, ...(isCurrent ? { border: '2px solid var(--amber)' } : null) }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: 18 }}>{t.name}</h2>
                {isCurrent && <span className="tag t-prem">Seu plano</span>}
              </div>
              {t.description && <p className="sub" style={{ fontSize: 14 }}>{t.description}</p>}
              <div className="tags">
                {t.isDefault
                  ? <span className="tag t-free">Cursos e unidades gratuitos</span>
                  : t.categories.map((c) => <span key={c.slug} className="tag" style={{ borderColor: 'rgba(155,123,255,.55)', color: '#c9b9ff' }}>{c.name}</span>)}
              </div>
              {t.isDefault ? (
                <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--green)' }}>Grátis</div>
              ) : prices.length ? (
                <div className="plans" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))' }} role="radiogroup" aria-label={`Ciclo do ${t.name}`}>
                  {prices.map((p) => (
                    <button key={p.id} role="radio" aria-checked={p.id === chosen?.id} onClick={() => setPicked({ ...picked, [t.code]: p.id })} className={cx('card plan', p.id === chosen?.id && 'best')}>
                      <b>{fmt.money(p.priceCents, p.currency)}</b>
                      <small>{PER[p.interval] ?? ''}{p.trialDays ? ` · ${p.trialDays} dias grátis` : ''}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <b style={{ color: 'var(--dim)' }}>Preço em breve</b>
              )}

              {!t.isDefault && action && prices.length > 0 && (lower ? (
                <p style={{ fontSize: 13, color: 'var(--dim)' }}>Para mudar para este plano, cancele o atual (ele vale até o fim do período) e assine depois.</p>
              ) : openTier === t.code ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }} htmlFor={`doc-${t.code}`}>CPF ou CNPJ de quem paga</label>
                  <input id={`doc-${t.code}`} className="inp" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" maxLength={18} value={doc} onChange={(ev) => setDoc(maskDocument(ev.target.value))} />
                  <p className="note" style={{ textAlign: 'left' }}>O Asaas exige o documento para emitir a cobrança. Você vai para a fatura do Asaas e escolhe Pix, cartão ou boleto. Depois de pagar, volte aqui.</p>
                  <button className="btn" disabled={busy === t.code} onClick={() => checkout(t, chosen!)}>{busy === t.code ? 'Abrindo…' : `Ir para o pagamento · ${fmt.money(chosen!.priceCents, chosen!.currency)}`}</button>
                  <button className="skip" style={{ ...LINK, textDecoration: 'none', alignSelf: 'center' }} onClick={() => { setOpenTier(null); setMsg(null); }}>Voltar</button>
                </div>
              ) : (
                <button className="btn" disabled={!!pending} onClick={() => { setMsg(null); setOpenTier(t.code); }}>{action}</button>
              ))}
              {pending && !isCurrent && !t.isDefault && openTier !== t.code && prices.length > 0 && !lower && <p className="note" style={{ textAlign: 'left' }}>Há um pagamento pendente. Pague ou cancele antes de escolher outro plano.</p>}
              {msg?.at === t.code && <p role="alert" style={{ fontSize: 14, fontWeight: 800, color: 'var(--amber)' }}>{msg.text}</p>}
            </div>
          );
        })}
      </div>
      <p className="note">Pagamento seguro pelo Asaas. Pix e cartão liberam em minutos; boleto, em até 3 dias úteis. O cartão renova sozinho; Pix e boleto geram uma fatura nova a cada ciclo. Cancele quando quiser.</p>
    </div>
  );
}
