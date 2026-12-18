'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HANGAR_SLOTS, accessorySvg, errorMessage, type AstroMood, type AvatarSlot, type HangarItem } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Astro, Bar, Chip, Hud, Raw, cx } from '@/components/proto/ui';

/**
 * Hangar (hangar() do protótipo): personalização do astronauta, com traje, detalhes, viseira, cabeça e costas.
 * Os itens liberam por nível (cada 200 XP sobe um nível); alguns podem ser exclusivos do Premium.
 * A roupa escolhida aparece no astronauta de todas as telas.
 */
export default function HangarPage() {
  const { api } = useSession();
  const qc = useQueryClient();
  const hangar = useQuery({ queryKey: ['hangar'], queryFn: () => api.me.hangar() });
  const progress = useQuery({ queryKey: ['me', 'progress'], queryFn: () => api.me.progress() });
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const [slot, setSlot] = useState<AvatarSlot>('SUIT');
  const [mood, setMood] = useState<AstroMood>('wave');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setMood('idle'), 1600);
    return () => clearTimeout(t);
  }, [mood]);

  const equip = useMutation({
    mutationFn: (item: HangarItem) => api.me.equip(item.id),
    onSuccess: (h) => { qc.setQueryData(['hangar'], h); setMood('celebrate'); setMsg(null); },
    onError: (e) => setMsg(errorMessage(e)),
  });

  const hud = <Hud streak={home.data?.progress.streakDays ?? 0} xp={home.data?.progress.totalXp ?? 0} premium={home.data?.premium} />;
  if (hangar.isLoading) return <div className="wrap">{hud}<Loading /></div>;
  if (hangar.error) return <div className="wrap">{hud}<ErrorBox error={hangar.error} onRetry={() => hangar.refetch()} /></div>;
  const h = hangar.data!;
  const items = h.slots.find((s) => s.slot === slot)?.items ?? [];
  const p = progress.data;

  function pick(item: HangarItem) {
    if (item.equipped) { setMood('wave'); return; }
    if (!item.unlocked) {
      setMsg(item.premiumOnly && h.level >= item.requiredLevel ? `${item.name} é exclusivo do Premium.` : `${item.name} libera no nível ${item.requiredLevel}. Cada 200 XP sobe um nível.`);
      return;
    }
    equip.mutate(item);
  }

  return (
    <div className="wrap">
      {hud}
      <div className="stage" role="button" tabIndex={0} aria-label="Tocar no astronauta" onClick={() => setMood((m) => (m === 'celebrate' ? 'wave' : 'celebrate'))}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setMood((m) => (m === 'celebrate' ? 'wave' : 'celebrate')); }}>
        <div className="plat" />
        <Astro mood={mood} />
      </div>

      <div className="card lvl">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
          <span>Nível {h.level}</span>
          {p && <span style={{ color: 'var(--muted)' }}>{p.xpInLevel}/{p.xpForNextLevel} XP</span>}
        </div>
        <Bar value={p?.levelProgressPct ?? 0} />
      </div>

      <div className="cats">{HANGAR_SLOTS.map((c) => <Chip key={c.slot} label={c.label} on={c.slot === slot} onClick={() => { setSlot(c.slot); setMsg(null); }} />)}</div>

      <div className="items">{items.map((it) => <ItemCard key={it.id} item={it} busy={equip.isPending && equip.variables?.id === it.id} onPick={() => pick(it)} />)}</div>

      {msg && <p role="alert" style={{ fontWeight: 800, color: 'var(--amber)' }}>{msg}</p>}
      <p className="note">Cada 200 XP sobe um nível e libera roupas e acessórios novos. Toque no astronauta pra ver ele reagir.</p>
    </div>
  );
}

function ItemCard({ item, onPick, busy }: { item: HangarItem; onPick: () => void; busy: boolean }) {
  const icon = item.colorHex ? null : accessorySvg(item.key);
  const status = item.equipped ? 'Usando' : item.unlocked ? 'Liberado' : item.premiumOnly ? 'Premium' : `Nível ${item.requiredLevel}`;
  return (
    <button className={cx('card item', item.equipped && 'on')} aria-label={`${item.name}, ${status}`} aria-pressed={item.equipped} aria-busy={busy}
      style={!item.unlocked ? { opacity: 0.4, cursor: 'not-allowed' } : busy ? { opacity: 0.6 } : undefined} onClick={onPick}>
      <span className="sw" style={{ background: item.colorHex ?? (item.key === 'nada' ? 'rgba(255,255,255,.08)' : '#6a4de0') }}>
        {icon && <Raw html={icon} style={{ display: 'contents' }} />}
      </span>
      <b>{item.name}</b>
      <small>{status}</small>
    </button>
  );
}
