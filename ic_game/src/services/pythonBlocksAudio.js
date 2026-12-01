import AudioManager from "../game/managers/AudioManager";
import { pythonBlocksConfig } from "./pythonBlocksStorage";

let audioCtx = null;

function getContext() {
  if (!audioCtx && typeof window !== "undefined") {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playNote(
  frequency,
  startOffset,
  duration,
  { type = "sine", volume = 0.1, endFreq = null } = {},
) {
  const ctx = getContext();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

const SOUND_EFFECTS = {
  clique: () => playNote(540, 0, 0.05, { type: "triangle", volume: 0.07 }),
  pegar: () => playNote(420, 0, 0.05, { type: "triangle", volume: 0.06 }),
  encaixe: () =>
    playNote(300, 0, 0.09, { type: "square", volume: 0.05, endFreq: 460 }),
  sucesso: () => {
    playNote(523, 0, 0.12, { type: "triangle", volume: 0.09 });
    playNote(659, 0.09, 0.12, { type: "triangle", volume: 0.09 });
    playNote(784, 0.18, 0.2, { type: "triangle", volume: 0.09 });
  },
  erro: () =>
    playNote(220, 0, 0.18, { type: "sawtooth", volume: 0.06, endFreq: 140 }),
  tecla: () =>
    playNote(700 + Math.random() * 500, 0, 0.03, {
      type: "square",
      volume: 0.025,
    }),
  email: () => {
    playNote(880, 0, 0.1, { volume: 0.07 });
    playNote(1175, 0.12, 0.18, { volume: 0.07 });
  },
  vitoria: () =>
    [523, 659, 784, 1047].forEach((freq, i) =>
      playNote(freq, i * 0.11, 0.22, { type: "triangle", volume: 0.09 }),
    ),
  alerta: () => playNote(660, 0, 0.08, { type: "square", volume: 0.045 }),
};

export const pythonBlocksAudio = {
  play(name) {
    if (AudioManager.muted || !pythonBlocksConfig.som) return;
    const effect = SOUND_EFFECTS[name];
    if (effect) effect();
  },
};
