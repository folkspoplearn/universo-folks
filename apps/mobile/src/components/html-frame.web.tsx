import { useEffect, useRef, useState } from 'react';
import { CERTIFICATE_SIZE } from '@folks/shared';

/** Web (PWA): o mesmo HTML num iframe sem scripts, reduzido para caber na largura. */
export function HtmlFrame({ html }: { html: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / CERTIFICATE_SIZE.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      <iframe srcDoc={html} title="Certificado" sandbox="" scrolling="no" style={{ width: CERTIFICATE_SIZE.width, height: CERTIFICATE_SIZE.height, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} />
    </div>
  );
}
