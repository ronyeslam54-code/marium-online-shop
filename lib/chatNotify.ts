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

export function playChatBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(1.2, now);
    filter.connect(ctx.destination);

    // Soft Messenger-like "paking-paking" double bubble pop
    const pops = [
      { start: 0.0, dur: 0.095, fStart: 520, fEnd: 880, peak: 0.16 },
      { start: 0.12, dur: 0.115, fStart: 690, fEnd: 1120, peak: 0.19 },
    ];

    for (const p of pops) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(p.fStart, now + p.start);
      osc.frequency.exponentialRampToValueAtTime(p.fEnd, now + p.start + p.dur * 0.65);

      gain.gain.setValueAtTime(0.0001, now + p.start);
      gain.gain.linearRampToValueAtTime(p.peak, now + p.start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.start + p.dur);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + p.start);
      osc.stop(now + p.start + p.dur + 0.03);
    }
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
