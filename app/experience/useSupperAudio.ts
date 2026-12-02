"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Cue = "wax" | "paper" | "glass" | "match";
const length: Record<Cue, number> = { wax: .21, paper: .71, glass: 1.18, match: .38 };
const peak: Record<Cue, number> = { wax: .126, paper: .103, glass: .144, match: .088 };
const tau = Math.PI * 2;

function transient(t: number, attack: number, decay: number) {
  return t < 0 ? 0 : (1 - Math.exp(-t / attack)) * Math.exp(-t / decay);
}

// All cues are generated locally. The two channels differ only in their soft,
// short early reflections, keeping the sound just as clear on a phone speaker.
function createCueBuffer(ac: AudioContext, cue: Cue) {
  const rate = ac.sampleRate;
  const frames = Math.ceil(length[cue] * rate);
  const buffer = ac.createBuffer(2, frames, rate);
  const dry = new Float32Array(frames);
  const alpha = (hz: number) => 1 - Math.exp(-tau * hz / rate);
  const bassFilter = alpha(420), midFilter = alpha(1750), airFilter = alpha(5300);
  let low = 0, mid = 0, high = 0;

  function sample(t: number, body: number, fibre: number) {
    switch (cue) {
      case "wax": {
        const pop = transient(t - .018, .0015, .018);
        const release = transient(t - .032, .001, .008);
        const pull = transient(t, .008, .022);
        const pitch = tau * (142 * t + 3.2 * (1 - Math.exp(-t * 30)));
        const chips = .21 * transient(t - .052, .0007, .006) + .12 * transient(t - .081, .001, .009);
        return pull * body * .26 + pop * (Math.sin(pitch) * .42 + body * 1.3) + (release * .8 + chips) * fibre;
      }
      case "paper": {
        // Two overlapping strokes of stiff paper, with tiny creases inside the swells.
        const fold = transient(t, .045, .085) + .83 * transient(t - .21, .063, .105);
        const creases = .23 * transient(t - .092, .0015, .011)
          + .32 * transient(t - .228, .0016, .009)
          + .25 * transient(t - .364, .0016, .012)
          + .12 * transient(t - .474, .0018, .009);
        const texture = .71 + .17 * Math.sin(t * 106) + .12 * Math.sin(t * 161 + .8);
        return (body * .86 + fibre * .67) * fold * texture + fibre * creases;
      }
      case "glass": {
        // Inharmonic glass modes decay independently after the first soft contact.
        const ring = (hz: number, decay: number) => Math.sin(tau * hz * t) * transient(t, .0024, decay);
        return .63 * ring(1246, .202) + .19 * ring(2711, .132) + .12 * ring(3448, .094)
          + .05 * ring(4983, .054) + fibre * transient(t, .001, .007) * .23;
      }
      case "match": {
        // Rough phosphor grains scrape first, then a quieter, lower rush as the flame catches.
        const scrape = transient(t, .005, .035);
        const grit = .64 + .36 * Math.sin(tau * (68 * t + 740 * t * t));
        const strike = transient(t - .044, .0011, .011);
        const flame = transient(t - .058, .016, .060);
        return (body * .55 + fibre * 1.13) * scrape * grit
          + fibre * .48 * strike + (body * .85 + fibre * .12) * flame;
      }
    }
  }

  for (let i = 0; i < frames; i++) {
    const noise = Math.random() * 2 - 1;
    low += bassFilter * (noise - low);
    mid += midFilter * (noise - mid);
    high += airFilter * (noise - high);
    const tail = Math.min(1, (frames - 1 - i) / (rate * .012));
    dry[i] = sample(i / rate, mid - low, high - mid) * tail;
  }
  let loudest = 0;
  for (let channel = 0; channel < 2; channel++) {
    const out = buffer.getChannelData(channel);
    const delay = Math.round(rate * (channel === 0 ? .022 : .031));
    const reflection = cue === "glass" ? .107 : .044;
    for (let i = 0; i < frames; i++) {
      out[i] = dry[i] + (i >= delay ? reflection * dry[i - delay] : 0);
      loudest = Math.max(loudest, Math.abs(out[i]));
    }
  }
  const scale = peak[cue] / Math.max(.0001, loudest);
  for (let channel = 0; channel < 2; channel++) {
    const out = buffer.getChannelData(channel);
    for (let i = 0; i < frames; i++) out[i] *= scale;
  }
  return buffer;
}

export default function useSupperAudio() {
  const context = useRef<AudioContext | null>(null);
  const sounds = useRef(new Map<Cue, AudioBuffer>());
  const sources = useRef(new Set<AudioBufferSourceNode>());
  const enabled = useRef(false);
  const generation = useRef(0);
  const [audible, setAudible] = useState(false);

  const silence = useCallback(() => {
    for (const source of sources.current) {
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    sources.current.clear();
  }, []);

  const play = useCallback((cue: Cue) => {
    const ac = context.current;
    if (!enabled.current || document.hidden || ac?.state !== "running") return;
    let buffer = sounds.current.get(cue);
    if (!buffer) {
      buffer = createCueBuffer(ac, cue);
      sounds.current.set(cue, buffer);
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.connect(ac.destination);
    sources.current.add(source);
    source.onended = () => {
      sources.current.delete(source);
      source.disconnect();
    };
    source.start();
  }, []);

  const toggle = useCallback(async () => {
    const current = ++generation.current;
    enabled.current = !enabled.current;
    if (!enabled.current) {
      setAudible(false);
      silence();
      await context.current?.suspend().catch(() => {});
      return;
    }
    try {
      const ac = context.current ?? new AudioContext({ latencyHint: "interactive" });
      context.current = ac;
      await ac.resume();
      if (current !== generation.current) return;
      enabled.current = ac.state === "running";
      setAudible(enabled.current);
    } catch {
      if (current === generation.current) {
        enabled.current = false;
        setAudible(false);
      }
    }
  }, [silence]);

  useEffect(() => {
    function onVisibility() {
      if (document.hidden) silence();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [silence]);

  useEffect(() => () => {
    generation.current++;
    enabled.current = false;
    silence();
    sounds.current.clear();
    void context.current?.close().catch(() => {});
    context.current = null;
  }, [silence]);

  return { audible, toggle, play };
}
