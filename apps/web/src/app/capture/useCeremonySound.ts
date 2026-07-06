"use client";

import { useRef, useCallback } from "react";

/**
 * Web Audio ceremony sounds (ported from prototypes/capture.html).
 * iOS has no async haptics, so audio + motion carry the feel (ux-principles.md).
 * All synthesized — no assets. Silent until the first user gesture unlocks the
 * AudioContext.
 */
export function useCeremonySound() {
  const acRef = useRef<AudioContext | null>(null);

  const ctx = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!acRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      acRef.current = new AC();
    }
    if (acRef.current.state === "suspended") void acRef.current.resume();
    return acRef.current;
  }, []);

  const tick = useCallback(() => {
    const ac = ctx();
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(2100, t);
    o.frequency.exponentialRampToValueAtTime(760, t + 0.035);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.06);
  }, [ctx]);

  const shutter = useCallback(() => {
    const ac = ctx();
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.13);
  }, [ctx]);

  const success = useCallback(() => {
    const ac = ctx();
    if (!ac) return;
    const t0 = ac.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const t = t0 + i * 0.085;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.32);
    });
  }, [ctx]);

  return { tick, shutter, success };
}
