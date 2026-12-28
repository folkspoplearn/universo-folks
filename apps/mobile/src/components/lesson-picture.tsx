import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { LESSON_MEDIA_CSS } from '@folks/shared';

/** proporção da figura, para reservar o espaço antes de desenhar */
const ratioOf = (html: string) => { const m = html.match(/viewBox="[\d.\s-]*?\s([\d.]+)\s([\d.]+)"/); return m ? Number(m[2]) / Number(m[1]) : 0.4; };
const page = (html: string) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"><style>html,body{margin:0;background:transparent;overflow:hidden}${LESSON_MEDIA_CSS}</style></head><body><div class="lm" id="p">${html}</div><script>var p=document.getElementById('p');function h(){window.ReactNativeWebView.postMessage(String(p.getBoundingClientRect().height))}new ResizeObserver(h).observe(p);h()</script></body></html>`;

/**
 * Figura animada da aula (cena ou quadro do simulador). O react-native-svg não anima nem conhece os filtros
 * das fotos, então ela roda num WebView sem internet; trocar de quadro não recarrega a página.
 */
export function LessonPicture({ html, label }: { html: string; label?: string }) {
  const view = useRef<WebView<object>>(null);
  // a página abre com a primeira figura; as seguintes entram por injeção, sem piscar
  const [first] = useState(html);
  const source = useMemo(() => ({ html: page(first) }), [first]);
  const shown = useRef(first);
  const ready = useRef(false);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState<number | null>(null);
  const show = useCallback((next: string) => {
    if (!ready.current || shown.current === next) return;
    shown.current = next;
    // < vira \u003c: a figura entra como texto, nunca fecha o script
    view.current?.injectJavaScript(`document.getElementById('p').innerHTML=${JSON.stringify(next).replace(/</g, '\\u003c')};true;`);
  }, []);
  useEffect(() => { show(html); }, [html, show]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: height ?? Math.round(width * ratioOf(first)), overflow: 'hidden' }}>
      <WebView<object> ref={view} source={source} originWhitelist={['about:blank']} javaScriptEnabled scrollEnabled={false} setSupportMultipleWindows={false}
        onLoadEnd={() => { ready.current = true; shown.current = first; show(html); }} onContentProcessDidTerminate={() => { ready.current = false; view.current?.reload(); }}
        onMessage={(e) => { const h = Math.ceil(Number(e.nativeEvent.data)); if (h > 0 && h < 2000) setHeight(h); }}
        style={{ flex: 1, backgroundColor: 'transparent', opacity: 0.99 }} />
    </View>
  );
}
