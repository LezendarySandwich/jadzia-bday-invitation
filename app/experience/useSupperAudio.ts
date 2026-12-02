"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Cue = "paper" | "match" | "crackle" | "glass";

export default function useSupperAudio() {
  const context = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);
  const enabled = useRef(false);
  const [audible, setAudible] = useState(false);

  const play = useCallback((cue: Cue) => {
    const ac = context.current,
      out = output.current;
    if (
      !ac ||
      !out ||
      !enabled.current ||
      document.hidden ||
      ac.state !== "running"
    )
      return;
    const start = ac.currentTime;
    if (cue === "glass") {
      [1088, 2904, 4332].forEach((frequency, i) => {
        const tone = ac.createOscillator(),
          envelope = ac.createGain();
        tone.frequency.setValueAtTime(frequency, start);
        tone.frequency.exponentialRampToValueAtTime(
          frequency * 0.997,
          start + 0.55,
        );
        envelope.gain.setValueAtTime(0.00001, start);
        envelope.gain.exponentialRampToValueAtTime(
          0.13 / (1 + i * 2),
          start + 0.006,
        );
        envelope.gain.exponentialRampToValueAtTime(
          0.00001,
          start + 0.95 / (1 + i * 0.2),
        );
        tone.connect(envelope).connect(out);
        tone.start(start);
        tone.stop(start + 1);
        tone.onended = () => {
          tone.disconnect();
          envelope.disconnect();
        };
      });
      return;
    }
    const duration = cue === "crackle" ? 0.035 : cue === "paper" ? 0.52 : 0.24;
    const noise = ac.createBuffer(
      1,
      Math.ceil(ac.sampleRate * duration),
      ac.sampleRate,
    );
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / ac.sampleRate;
      const folds =
        cue === "paper"
          ? 0.1 + 0.9 * Math.pow(Math.sin(t * 24 + Math.sin(t * 33)), 6)
          : 0.2 + 0.8 * Math.exp(-t * 29);
      samples[i] = (Math.random() * 2 - 1) * folds;
    }
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      envelope = ac.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(cue === "paper" ? 2700 : 4600, start);
    filter.frequency.exponentialRampToValueAtTime(950, start + duration);
    envelope.gain.setValueAtTime(0.00001, start);
    envelope.gain.exponentialRampToValueAtTime(
      cue === "crackle" ? 0.038 : cue === "paper" ? 0.19 : 0.12,
      start + 0.012,
    );
    envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    source.connect(filter).connect(envelope).connect(out);
    source.start(start);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
  }, []);
  async function toggle() {
    if (enabled.current) {
      enabled.current = false;
      setAudible(false);
      if (context.current) await context.current.suspend().catch(() => {});
      return;
    }
    try {
      const ac = context.current ?? new AudioContext();
      context.current = ac;
      if (!output.current) {
        output.current = ac.createGain();
        output.current.gain.value = 0.35;
        output.current.connect(ac.destination);
      }
      await ac.resume();
      enabled.current = true;
      setAudible(true);
      play("match");
    } catch {
      enabled.current = false;
      setAudible(false);
    }
  }
  useEffect(() => {
    if (!audible) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          play("crackle");
          schedule();
        },
        2800 + Math.random() * 5700,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, [audible, play]);
  useEffect(
    () => () => {
      enabled.current = false;
      void context.current?.close().catch(() => {});
      context.current = null;
      output.current = null;
    },
    [],
  );
  return { audible, toggle, play };
}
