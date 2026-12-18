/** افکت‌های صوتی اختیاری با WebAudio (بدون فایل صوتی) */
let ctx: AudioContext | null = null;
let enabled = false;

try {
  enabled = localStorage.getItem("gyp.sound") === "1";
} catch {
  /* نادیده */
}

export function soundEnabled() {
  return enabled;
}
export function setSound(v: boolean) {
  enabled = v;
  try {
    localStorage.setItem("gyp.sound", v ? "1" : "0");
  } catch {
    /* نادیده */
  }
  if (v) play("click");
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export type Sfx = "click" | "tick" | "warn" | "end" | "card" | "turn" | "win" | "block";

export function play(kind: Sfx) {
  if (!enabled) return;
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    switch (kind) {
      case "click":
        tone(660, 0, 0.08, "triangle");
        break;
      case "tick":
        tone(880, 0, 0.05, "square", 0.04);
        break;
      case "warn":
        tone(1040, 0, 0.12, "square", 0.07);
        break;
      case "end":
        tone(523, 0, 0.25, "sawtooth", 0.08);
        tone(392, 0.25, 0.25, "sawtooth", 0.08);
        tone(262, 0.5, 0.5, "sawtooth", 0.08);
        break;
      case "card":
        [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.25, "triangle", 0.07));
        break;
      case "block":
        tone(200, 0, 0.2, "square", 0.08);
        tone(150, 0.12, 0.3, "square", 0.08);
        break;
      case "turn":
        tone(440, 0, 0.18, "sine", 0.09);
        tone(660, 0.14, 0.3, "sine", 0.09);
        break;
      case "win":
        [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.4, "triangle", 0.08));
        break;
    }
  } catch {
    /* نادیده */
  }
}
