import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { narrationFor, speechGuardMs, speechParts, type Narration } from '@folks/shared';
import { useSession } from './session';
import { playSound, stopSound } from './sound';

/**
 * Narrador (cursos da Escola): voz do próprio aparelho em pt-BR (Android TextToSpeech, iOS
 * AVSpeechSynthesizer, pelo expo-speech). Não usa a voz do navegador dentro de WebView.
 * - Uma fala por vez: falar de novo, tocar outro som ou sair da tela para a fala anterior.
 * - iPhone: o modo de áudio "toca no silencioso" é ligado antes (playSound -> audioMode).
 * - Trecho em inglês no meio da fala usa a voz en-US do aparelho (speechParts).
 * - Respeita a preferência "Narração em voz alta" dos Ajustes (desligada = nem o automático fala).
 * Nada é gravado: o app só fala.
 */
export function useNarrator(courseNarration: Narration | null | undefined) {
  const { api } = useSession();
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences(), staleTime: 5 * 60_000 });
  const mode = narrationFor(courseNarration, prefs.data?.narration);
  const [speaking, setSpeaking] = useState(false);
  const alive = useRef(true);
  const seq = useRef(0);

  useEffect(() => () => { alive.current = false; stopSound(); }, []);

  const say = useCallback(async (text: string) => {
    if (!text) return;
    const my = ++seq.current;
    setSpeaking(true);
    try {
      // trechos marcados em inglês ([[red]]) saem na voz em inglês, em sequência
      for (const p of speechParts(text)) {
        if (my !== seq.current || !alive.current) break;
        await playSound({ kind: 'TTS', lang: p.lang, text: p.text });
      }
    }
    finally { if (alive.current && my === seq.current) setSpeaking(false); }
  }, []);

  const stop = useCallback(() => { seq.current++; stopSound(); setSpeaking(false); }, []);

  return { mode, speaking, say, stop };
}

/**
 * Modo automático: fala `text` sempre que `key` muda (nova tela, nova pergunta). Um pequeno atraso
 * deixa a tela trocar antes; trocar de novo antes disso cancela a fala anterior.
 */
export function useAutoSpeak(n: ReturnType<typeof useNarrator>, key: string, text: string) {
  const { mode, say } = n;
  useEffect(() => {
    if (mode !== 'auto' || !text) return;
    const t = setTimeout(() => { void say(text); }, 350);
    return () => clearTimeout(t);
    // fala só quando a tela muda, não a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key]);
}

/**
 * Aula da Escola: fala a explicação da tela e a pergunta, e diz se a atividade ainda espera.
 * `hold` = há atividade para liberar. Libera quando a fala termina, quando a pessoa pula ou, como garantia,
 * pelo tempo estimado do texto. Sem narração automática (ou desligada nos Ajustes) não há espera.
 */
export function useExplanation(n: ReturnType<typeof useNarrator>, key: string, text: string, hold: boolean) {
  const { mode, say, stop } = n;
  const [heard, setHeard] = useState('');
  useEffect(() => {
    if (mode !== 'auto' || !text) return;
    let live = true;
    const free = () => { if (live) setHeard(key); };
    const t = setTimeout(() => { void say(text).then(free); }, 350);
    const guard = setTimeout(free, speechGuardMs(text));
    return () => { live = false; clearTimeout(t); clearTimeout(guard); };
    // fala só quando a tela muda, não a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key]);
  return { waiting: hold && mode === 'auto' && !!text && heard !== key, skip: () => { setHeard(key); stop(); } };
}
