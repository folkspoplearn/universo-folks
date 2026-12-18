'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ProtoIcon } from '@folks/shared';
import { useSession } from '@/lib/session';
import { Icon, cx } from './ui';
import Image from 'next/image';

type TabKey = 'index' | 'planetas' | 'hangar' | 'empresa' | 'premium' | 'ajustes';
const ICON: Record<TabKey, ProtoIcon> = { index: 'tabHome', planetas: 'tabCourses', hangar: 'tabHangar', empresa: 'tabOrg', premium: 'tabPrem', ajustes: 'tabCfg' };
const TITLE: Record<TabKey, string> = { index: 'Início', planetas: 'Cursos', hangar: 'Hangar', empresa: 'Empresa', premium: 'Premium', ajustes: 'Ajustes' };
const HREF: Record<TabKey, string> = { index: '/estudar', planetas: '/estudar/planetas', hangar: '/estudar/hangar', empresa: '/estudar/empresa', premium: '/estudar/premium', ajustes: '/estudar/ajustes' };

/** Telas em que a barra some (como no protótipo: aula, prática, prova e boas-vindas ocupam a tela toda). */
export const noTabs = (path: string) => /^\/estudar\/(aula|boas-vindas)(\/|$)/.test(path) || /^\/estudar\/curso\/[^/]+\/prova/.test(path);

/** A aba acesa: planeta e trilha acendem a aba de onde a pessoa veio (?de=cursos). */
function activeTab(path: string, from: string | null): TabKey {
  const p = path.replace(/\/$/, '');
  if (p === '/estudar/planetas') return 'planetas';
  if (/^\/estudar\/(planeta|curso)\//.test(p)) return from === 'cursos' ? 'planetas' : 'index';
  if (p === '/estudar/hangar') return 'hangar';
  if (p === '/estudar/empresa') return 'empresa';
  if (p === '/estudar/premium') return 'premium';
  if (p === '/estudar/ajustes' || p.startsWith('/estudar/certificados')) return 'ajustes';
  return 'index';
}

/**
 * nav.tabs do protótipo: Início, Cursos, Hangar, Premium (Empresa para quem estuda pela empresa) e Ajustes.
 * No celular fica embaixo; a partir de 960 px o próprio CSS do protótipo a transforma na lateral com a logo.
 */
export function ProtoTabs() {
  const path = usePathname();
  const from = useSearchParams().get('de');
  const { context } = useSession();
  if (noTabs(path)) return null;
  const keys: TabKey[] = ['index', 'planetas', 'hangar', context?.mode === 'TENANT' ? 'empresa' : 'premium', 'ajustes'];
  const on = activeTab(path, from);
  return (
    <nav className="tabs n5" aria-label="Principal">
      <div className="in">
        <Image className="navlogo" src="/folks-logo.png" alt="Folks Poplearning" width={317} height={133} />
        {keys.map((k) => (
          <Link key={k} href={HREF[k]} className={cx('tab', on === k && 'on')} aria-current={on === k ? 'page' : undefined}>
            <Icon name={ICON[k]} />{TITLE[k]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
