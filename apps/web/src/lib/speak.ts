import { pickVoice, speechParts } from '@folks/shared';

/**
 * Fala curta no toque, só onde ouvir faz parte da atividade (ditado, vogais, frases em inglês). A web não tem a
 * narração completa do app (ADR 0017).
 */
export const canSpeak = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;
export const stopSpeaking = (): void => { if (canSpeak()) window.speechSynthesis.cancel(); };
export const speakIn = (lang: string, text: string): void => say([{ lang, text }]);
export const speak = (text: string): void => say(speechParts(text));
function say(parts: Array<{ lang: string; text: string }>): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  for (const p of parts) {
    const u = new SpeechSynthesisUtterance(p.text);
    u.lang = p.lang;
    const v = pickVoice(synth.getVoices().map((x) => ({ identifier: x.voiceURI, language: x.lang, x })), p.lang);
    if (v) u.voice = v.x;
    synth.speak(u);
  }
}
