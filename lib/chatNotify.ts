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
    // Messenger-style double "paking-paking" pop/chime
    const notes = [
      { start: 0, dur: 0.085, f1: 580, f2: 960, peak: 0.22 },
      { start: 0.13, dur: 0.11, f1: 720, f2: 1240, peak: 0.25 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.f1, now + n.start);
      osc.frequency.exponentialRampToValueAtTime(n.f2, now + n.start + n.dur * 0.75);

      gain.gain.setValueAtTime(0.0001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.peak, now + n.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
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
