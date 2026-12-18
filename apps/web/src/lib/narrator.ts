'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { narrationFor, pickVoice, speechParts, type Narration } from '@folks/shared';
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

  useEffect(() => () => { seq.current++; if (canSpeak()) window.speechSynthesis.cancel(); }, []);

  const say = useCallback((text: string) => {
    if (!canSpeak() || !text) return;
    const parts = speechParts(text);
    if (!parts.length) return;
    const my = ++seq.current;
    const synth = window.speechSynthesis;
    synth.cancel();
    setSpeaking(true);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.text);
      u.lang = p.lang;
      const v = pickVoice(synth.getVoices().map((x) => ({ identifier: x.voiceURI, language: x.lang, x })), p.lang);
      if (v) u.voice = v.x;
      if (i === parts.length - 1) u.onend = u.onerror = () => { if (seq.current === my) setSpeaking(false); };
      synth.speak(u);
    });
  }, []);

  const stop = useCallback(() => {
    seq.current++;
    if (canSpeak()) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  return { mode, speaking, say, stop };
}
export type Narrator = ReturnType<typeof useNarrator>;

/**
 * Modo automático: fala `text` sempre que `key` muda (nova tela, nova pergunta). Um pequeno atraso
 * deixa a tela trocar antes; trocar de novo antes disso cancela a fala anterior.
 */
export function useAutoSpeak(n: Narrator, key: string, text: string) {
  const { mode, say } = n;
  useEffect(() => {
    if (mode !== 'auto' || !text) return;
    const t = setTimeout(() => say(text), 350);
    return () => clearTimeout(t);
    // fala só quando a tela muda, não a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key]);
}
