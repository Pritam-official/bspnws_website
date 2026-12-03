// Synthesized cute robot sound effects using the browser Web Audio API.
// Zero external audio files required and zero chat data stored.

export type BotSoundType =
  | "pickup"
  | "throw"
  | "bounce"
  | "fall"
  | "wakeup"
  | "step"
  | "wave"
  | "jump"
  | "dance"
  | "scan"
  | "cheer"
  | "logoPop"
  | "logoToss"
  | "logoCatch"
  | "loginCelebrate"
  | "chatOpen"
  | "chatClose"
  | "msgSend"
  | "msgReceive"
  | "privacyBlock";

const MUTE_STORAGE_KEY = "bspnws_bot_sound_muted";

let audioCtx: AudioContext | null = null;
let isMuted = false;

if (typeof window !== "undefined") {
  try {
    isMuted = window.localStorage.getItem(MUTE_STORAGE_KEY) === "true";
  } catch {
    isMuted = false;
  }
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function unlockBotAudio(): void {
  const ctx = getContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
}

export function getBotSoundMuted(): boolean {
  return isMuted;
}

export function setBotSoundMuted(muted: boolean): void {
  isMuted = muted;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // ignore storage errors
    }
  }
}

function playTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startTimeOffset?: number;
    duration: number;
    gain?: number;
  }
) {
  const now = ctx.currentTime + (opts.startTimeOffset ?? 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.startFreq, now);
  if (opts.endFreq !== undefined && opts.endFreq !== opts.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.endFreq),
      now + opts.duration
    );
  }

  const peak = opts.gain ?? 0.08;
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, opts.duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

function playSoftNoiseBurst(ctx: AudioContext, duration = 0.12, gainVal = 0.05) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(420, ctx.currentTime);

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gainVal, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  noise.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  noise.start();
}

export function playBotSound(sound: BotSoundType, fromUserGesture = false): void {
  if (isMuted) return;
  const ctx = getContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    if (fromUserGesture) {
      void ctx.resume().catch(() => {});
    } else {
      // Respect browser autoplay rules before first user interaction
      return;
    }
  }

  switch (sound) {
    case "pickup":
      // Cute surprised upward chirp
      playTone(ctx, { type: "sine", startFreq: 420, endFreq: 760, duration: 0.11, gain: 0.09 });
      playTone(ctx, { type: "triangle", startFreq: 680, endFreq: 980, startTimeOffset: 0.06, duration: 0.09, gain: 0.07 });
      break;

    case "throw":
      // Playful "wheee!" sweep
      playTone(ctx, { type: "sine", startFreq: 520, endFreq: 1080, duration: 0.16, gain: 0.08 });
      playTone(ctx, { type: "sine", startFreq: 1080, endFreq: 480, startTimeOffset: 0.15, duration: 0.18, gain: 0.06 });
      break;

    case "bounce":
      // Rubber boing
      playTone(ctx, { type: "triangle", startFreq: 240, endFreq: 580, duration: 0.12, gain: 0.09 });
      playTone(ctx, { type: "sine", startFreq: 560, endFreq: 340, startTimeOffset: 0.1, duration: 0.1, gain: 0.06 });
      break;

    case "fall":
      // Impact thud + dizzy descending robot warble
      playSoftNoiseBurst(ctx, 0.14, 0.08);
      playTone(ctx, { type: "triangle", startFreq: 170, endFreq: 58, duration: 0.16, gain: 0.12 });
      playTone(ctx, { type: "sine", startFreq: 480, endFreq: 290, startTimeOffset: 0.14, duration: 0.14, gain: 0.06 });
      playTone(ctx, { type: "sine", startFreq: 390, endFreq: 240, startTimeOffset: 0.28, duration: 0.15, gain: 0.05 });
      break;

    case "wakeup":
      // Cheerful ascending robot boot-up chime
      playTone(ctx, { type: "triangle", startFreq: 392, endFreq: 410, startTimeOffset: 0.0, duration: 0.09, gain: 0.07 });
      playTone(ctx, { type: "triangle", startFreq: 523, endFreq: 535, startTimeOffset: 0.09, duration: 0.09, gain: 0.07 });
      playTone(ctx, { type: "triangle", startFreq: 659, endFreq: 675, startTimeOffset: 0.18, duration: 0.09, gain: 0.08 });
      playTone(ctx, { type: "sine", startFreq: 784, endFreq: 880, startTimeOffset: 0.27, duration: 0.15, gain: 0.08 });
      break;

    case "step":
      // Very soft mechanical pit-pat footstep
      playTone(ctx, { type: "sine", startFreq: 190, endFreq: 110, duration: 0.045, gain: 0.022 });
      break;

    case "wave":
      // Friendly "bee-boop"
      playTone(ctx, { type: "sine", startFreq: 587, endFreq: 659, duration: 0.08, gain: 0.06 });
      playTone(ctx, { type: "sine", startFreq: 784, endFreq: 880, startTimeOffset: 0.09, duration: 0.1, gain: 0.06 });
      break;

    case "jump":
      playTone(ctx, { type: "sine", startFreq: 360, endFreq: 740, duration: 0.13, gain: 0.06 });
      break;

    case "dance":
      playTone(ctx, { type: "triangle", startFreq: 523, startTimeOffset: 0.0, duration: 0.08, gain: 0.05 });
      playTone(ctx, { type: "triangle", startFreq: 659, startTimeOffset: 0.09, duration: 0.08, gain: 0.05 });
      playTone(ctx, { type: "triangle", startFreq: 784, startTimeOffset: 0.18, duration: 0.12, gain: 0.06 });
      break;

    case "scan":
      playTone(ctx, { type: "sine", startFreq: 920, endFreq: 1120, startTimeOffset: 0.0, duration: 0.07, gain: 0.045 });
      playTone(ctx, { type: "sine", startFreq: 920, endFreq: 1120, startTimeOffset: 0.11, duration: 0.07, gain: 0.045 });
      break;

    case "cheer":
      playTone(ctx, { type: "sine", startFreq: 523, startTimeOffset: 0.0, duration: 0.16, gain: 0.05 });
      playTone(ctx, { type: "sine", startFreq: 659, startTimeOffset: 0.05, duration: 0.16, gain: 0.05 });
      break;

    case "logoPop":
      // Chest hatch open + logo pop out
      playTone(ctx, { type: "triangle", startFreq: 320, endFreq: 680, duration: 0.12, gain: 0.07 });
      playTone(ctx, { type: "sine", startFreq: 740, endFreq: 980, startTimeOffset: 0.08, duration: 0.1, gain: 0.06 });
      break;

    case "logoToss":
      // Playful upward toss chime
      playTone(ctx, { type: "sine", startFreq: 480, endFreq: 960, duration: 0.14, gain: 0.065 });
      break;

    case "logoCatch":
      // Crisp bouncy catch boop
      playTone(ctx, { type: "triangle", startFreq: 640, endFreq: 420, duration: 0.09, gain: 0.06 });
      break;

    case "loginCelebrate":
      // Joyful fanfare arpeggio when user logs in successfully!
      playTone(ctx, { type: "triangle", startFreq: 523.25, startTimeOffset: 0.0, duration: 0.1, gain: 0.08 });
      playTone(ctx, { type: "triangle", startFreq: 659.25, startTimeOffset: 0.09, duration: 0.1, gain: 0.08 });
      playTone(ctx, { type: "triangle", startFreq: 783.99, startTimeOffset: 0.18, duration: 0.1, gain: 0.09 });
      playTone(ctx, { type: "sine", startFreq: 1046.5, endFreq: 1100, startTimeOffset: 0.28, duration: 0.22, gain: 0.1 });
      playTone(ctx, { type: "triangle", startFreq: 783.99, startTimeOffset: 0.48, duration: 0.09, gain: 0.08 });
      playTone(ctx, { type: "sine", startFreq: 1046.5, endFreq: 1174.66, startTimeOffset: 0.58, duration: 0.28, gain: 0.1 });
      break;

    case "chatOpen":
      playTone(ctx, { type: "sine", startFreq: 540, endFreq: 780, duration: 0.1, gain: 0.07 });
      playTone(ctx, { type: "sine", startFreq: 780, endFreq: 960, startTimeOffset: 0.08, duration: 0.11, gain: 0.06 });
      break;

    case "chatClose":
      playTone(ctx, { type: "sine", startFreq: 720, endFreq: 460, duration: 0.11, gain: 0.06 });
      break;

    case "msgSend":
      playTone(ctx, { type: "sine", startFreq: 460, endFreq: 640, duration: 0.07, gain: 0.06 });
      break;

    case "msgReceive":
      playTone(ctx, { type: "sine", startFreq: 660, endFreq: 880, duration: 0.1, gain: 0.07 });
      break;

    case "privacyBlock":
      // Gentle two-tone caution beep when Privacy Filter blocks sensitive info
      playTone(ctx, { type: "triangle", startFreq: 440, endFreq: 390, startTimeOffset: 0.0, duration: 0.11, gain: 0.08 });
      playTone(ctx, { type: "triangle", startFreq: 370, endFreq: 310, startTimeOffset: 0.13, duration: 0.14, gain: 0.08 });
      break;
  }
}
