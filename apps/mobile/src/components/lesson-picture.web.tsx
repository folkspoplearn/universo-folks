import { createElement } from 'react';
import { LESSON_MEDIA_CSS } from '@folks/shared';

/** PWA: a figura entra direto na página. Vem só da nossa API, e o build recusa figura com código (ADR 0021). */
export function LessonPicture({ html, label }: { html: string; label?: string }) {
  return (
    <>
      {createElement('style', { href: 'lesson-media', precedence: 'default' }, LESSON_MEDIA_CSS)}
      <div className="lm" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
