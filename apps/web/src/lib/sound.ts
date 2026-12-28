'use client';

import { encodeWav, renderSequence, type SoundSpec } from '@folks/shared';

/** Som da questão ou da tela: voz do navegador (TTS), notas sintetizadas (mesmo motor do app) ou arquivo de áudio. */
let audio: HTMLAudioElement | null = null;
let url: string | null = null;

export function stopSound(): void {
  audio?.pause();
  audio = null;
  if (url) { URL.revokeObjectURL(url); url = null; }
  if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
}

export function playSound(spec: SoundSpec, onEnd?: () => void): void {
  if (typeof window === 'undefined') return;
  stopSound();
  if (spec.kind === 'TTS') {
    const u = new SpeechSynthesisUtterance(spec.text);
    u.lang = spec.lang;
    if (onEnd) u.onend = u.onerror = onEnd;
    window.speechSynthesis?.speak(u);
    return;
  }
  let src = spec.kind === 'URL' ? spec.url : '';
  if (spec.kind === 'NOTES') {
    const wav = encodeWav(renderSequence(spec.sequence));
    url = src = URL.createObjectURL(new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' }));
  }
  audio = new Audio(src);
  if (onEnd) { audio.onended = onEnd; audio.onerror = onEnd; }
  void audio.play().catch(() => onEnd?.());
}

/** Som de acerto/erro do protótipo (respeita "Efeitos sonoros" nos Ajustes), igual ao do app. */
export function sfx(ok: boolean): void {
  playSound({ kind: 'NOTES', sequence: ok ? [['n', 76], ['n', 83]] : [['c', 40, 'dim']] });
}
