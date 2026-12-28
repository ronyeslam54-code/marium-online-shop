let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function triggerPop(ctx: AudioContext, startTime: number, baseFreq: number, peakGain: number) {
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const oscGain = ctx.createGain();
  const overGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(baseFreq * 1.4, startTime);
  filter.Q.setValueAtTime(2.6, startTime);

  // Classic Messenger bubble pop: quick upward snap then crisp downward drop
  osc.type = "sine";
  osc.frequency.setValueAtTime(baseFreq * 0.72, startTime);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.55, startTime + 0.012);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, startTime + 0.068);

  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(baseFreq * 1.9, startTime);
  overtone.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, startTime + 0.045);

  oscGain.gain.setValueAtTime(0.0001, startTime);
  oscGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

  overGain.gain.setValueAtTime(0.0001, startTime);
  overGain.gain.linearRampToValueAtTime(peakGain * 0.35, startTime + 0.004);
  overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.048);

  osc.connect(oscGain);
  overtone.connect(overGain);
  oscGain.connect(filter);
  overGain.connect(filter);
  filter.connect(ctx.destination);

  osc.start(startTime);
  overtone.start(startTime);
  osc.stop(startTime + 0.085);
  overtone.stop(startTime + 0.055);
}

export function playChatBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    triggerPop(ctx, now, 760, 0.34);
    triggerPop(ctx, now + 0.135, 920, 0.38);
  } catch {
    // ignore autoplay/audio errors
  }
}

export function showChatNotification(title: string, body: string, tag = "mct-chat"): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  try {
    if (Notification.permission === "granted") {
      new Notification(title, { body, tag });
    } else if (Notification.permission === "default") {
      void Notification.requestPermission();
    }
  } catch {
    // ignore notification errors
  }
}
