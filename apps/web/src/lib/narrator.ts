'use client';

import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { narrationFor, pickVoice, speechGuardMs, speechParts, type Narration } from '@folks/shared';
import { useSession } from './session';
import { canSpeak } from './speak';

/**
 * Narrador (cursos da Escola): voz do próprio navegador/aparelho em pt-BR (SpeechSynthesis).
 * - Uma fala por vez: falar de novo ou sair da tela para a fala anterior.
 * - Trecho em inglês no meio da fala ([[red]]) usa a voz en-US (speechParts).
 * - Respeita a preferência "Narração em voz alta" dos Ajustes (desligada = nem o automático fala).
 * Se o navegador não tem voz de síntese, não há modo (o botão não aparece).
 */
export function useNarrator(courseNarration: Narration | null | undefined) {
  const { api } = useSession();
  const prefs = useQuery({ queryKey: ['me', 'preferences'], queryFn: () => api.me.preferences(), staleTime: 5 * 60_000 });
  const mode = canSpeak() ? narrationFor(courseNarration, prefs.data?.narration) : null;
  const [speaking, setSpeaking] = useState(false);
  const seq = useRef(0);
  // a fala em andamento: quem espera por ela e as frases (o Chrome perde o onend se ninguém guardar o objeto)
  const turn = useRef<{ done: () => void; lines: SpeechSynthesisUtterance[] } | null>(null);

  useEffect(() => () => { seq.current++; if (canSpeak()) window.speechSynthesis.cancel(); }, []);

  const stop = useCallback(() => {
    seq.current++;
    const t = turn.current;
    turn.current = null;
    if (canSpeak()) window.speechSynthesis.cancel();
    setSpeaking(false);
    t?.done();
  }, []);

  /** Resolve quando a fala termina, é interrompida ou o navegador não consegue falar. */
  const say = useCallback((text: string): Promise<void> => {
    stop();
    if (!canSpeak() || !text) return Promise.resolve();
    const synth = window.speechSynthesis;
    const voices = synth.getVoices().map((x) => ({ identifier: x.voiceURI, language: x.lang, x }));
    // com a lista carregada e sem voz do idioma, melhor calar do que ler com sotaque errado
    const lines = speechParts(text)
      .map((p) => ({ ...p, voice: pickVoice(voices, p.lang) }))
      .filter((p) => !voices.length || p.voice)
      // frase a frase: o Chrome corta falas longas no meio
      .flatMap((p) => p.text.replace(/([.!?…])\s+/g, '$1\n').split('\n').map((t) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = p.lang;
        if (p.voice) u.voice = p.voice.x;
        return u;
      }));
    if (!lines.length) return Promise.resolve();
    const my = seq.current;
    return new Promise((resolve) => {
      turn.current = { done: resolve, lines };
      setSpeaking(true);
      const end = () => { if (seq.current === my) { turn.current = null; setSpeaking(false); } resolve(); };
      // navegador que bloqueia a voz sem avisar (Safari): se nada começou a tocar, não prende ninguém
      const silent = setTimeout(end, 4000);
      lines[0].onstart = () => clearTimeout(silent);
      lines.forEach((u) => { u.onerror = () => { clearTimeout(silent); end(); }; synth.speak(u); });
      lines[lines.length - 1].onend = () => { clearTimeout(silent); end(); };
    });
  }, [stop]);

  return { mode, speaking, say, stop };
}
export type Narrator = ReturnType<typeof useNarrator>;
/** Narrador da aula, para as atividades falarem as rodadas e o retorno. Fora da aula narrada, null. */
export const NarratorContext = createContext<Narrator | null>(null);

/**
 * Modo automático: fala `text` sempre que `key` muda (nova tela, nova pergunta). Um pequeno atraso
 * deixa a tela trocar antes; trocar de novo antes disso cancela a fala anterior.
 */
export function useAutoSpeak(n: Narrator, key: string, text: string) {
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
export function useExplanation(n: Narrator, key: string, text: string, hold: boolean) {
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
