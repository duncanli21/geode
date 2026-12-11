import { LINES, RECORDED, type LineId } from './lines';

/** What to say: a fixed line (may have a human recording) and/or free text (synthetic voice). */
export type Utterance = { line?: LineId; text?: string };

let currentAudio: HTMLAudioElement | null = null;
let voice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  // Prefer voices that run on the device, since some browsers send text to an online voice.
  const local = english.filter((v) => v.localService);
  const pool = local.length ? local : english;
  const lang = navigator.language.toLowerCase();
  return pool.find((v) => v.lang.toLowerCase() === lang) ?? pool.find((v) => v.default) ?? pool[0] ?? null;
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    voice = pickVoice();
  };
}

export function stopSpeaking() {
  currentAudio?.pause();
  currentAudio = null;
  window.speechSynthesis?.cancel();
}

function synth(text: string) {
  const s = window.speechSynthesis;
  if (!s || !text) return;
  if (voice === undefined) voice = pickVoice();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.rate = 0.95;
  s.speak(u);
}

export function speak(what: Utterance | Utterance[]) {
  stopSpeaking();
  const parts = Array.isArray(what) ? what : [what];
  const queue: (() => Promise<void>)[] = [];
  for (const p of parts) {
    if (p.line && RECORDED.has(p.line)) {
      const src = `${import.meta.env.BASE_URL}voice/${p.line}.mp3`;
      queue.push(
        () =>
          new Promise((resolve) => {
            const a = new Audio(src);
            currentAudio = a;
            a.onended = a.onerror = () => resolve();
            a.play().catch(() => resolve());
          }),
      );
    } else if (p.line) {
      const t = LINES[p.line];
      queue.push(async () => synth(t));
    }
    if (p.text) {
      const t = p.text;
      queue.push(async () => synth(t));
    }
  }
  void queue.reduce((chain, step) => chain.then(step), Promise.resolve());
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
