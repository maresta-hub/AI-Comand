"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { captureDemo } from "./captureDemo";
import type { Signal, VoiceState } from "./fieldTypes";

// All audio stays inside this tab. One Web Audio graph feeds both the speakers and the field.
export default function useSignal() {
  const signal = useRef<Signal>({ level: 0, bass: 0, presence: 0 });
  const [mode, setMode] = useState<VoiceState>("idle");
  const [notice, setNotice] = useState("");
  const [track, setTrack] = useState<File | null>(null);
  const [listening, setListening] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const frame = useRef(0);
  const run = useRef(0);

  const finishCapture = useRef<((save?: boolean) => void) | null>(null);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<{ url: string; extension: string } | null>(
    null,
  );
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );

  const stop = useCallback(() => {
    run.current++;
    finishCapture.current?.();
    finishCapture.current = null;
    cancelAnimationFrame(frame.current);
    const src = source.current;
    if (src) {
      src.onended = null;
      src.stop();
      src.disconnect();
      source.current = null;
    }
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    signal.current = { level: 0, bass: 0, presence: 0 };
    const old = ctx.current;
    ctx.current = null;
    if (old && old.state !== "closed") void old.close();
  }, []);
  useEffect(() => () => stop(), [stop]);

  function chooseFile(next: File | null) {
    stop();
    setRecording(false);
    setListening(false);
    setMode("idle");
    setNotice("");
    setTrack(next);
  }

  async function activate(
    next: VoiceState,
    mic = false,
    canvas?: HTMLCanvasElement,
    tour?: (context: AudioContext, meter: AnalyserNode) => void,
  ) {
    stop();
    setRecording(!!canvas);
    if (canvas) setClip(null);
    setListening(false);
    setNotice("");
    if (
      !canvas &&
      !tour &&
      next === mode &&
      !mic &&
      (next !== "listening" || !listening)
    ) {
      setMode("idle");
      return;
    }
    setMode(canvas || tour ? "idle" : next);
    if (next !== "speaking" && !mic) return;
    const token = run.current;
    try {
      const ac = new AudioContext();
      ctx.current = ac;
      await ac.resume();
      if (token !== run.current) return;
      const meter = ac.createAnalyser();
      meter.fftSize = 1024;
      meter.smoothingTimeConstant = 0.25;
      let start = 0,
        duration = 0;
      let scene: VoiceState = "idle";
      if (mic) {
        const input = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (token !== run.current) {
          input.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = input;
        ac.createMediaStreamSource(input).connect(meter); // No microphone monitoring.
        setListening(true);
      } else {
        const buffer =
          track && !canvas
            ? await track.arrayBuffer()
            : await fetch("/core-voice.wav").then((r) => {
                if (!r.ok) throw new Error("Missing sample");
                return r.arrayBuffer();
              });
        if (token !== run.current) return;
        const decoded = await ac.decodeAudioData(buffer);
        if (token !== run.current) return;
        const player = ac.createBufferSource();
        player.buffer = decoded;
        duration = decoded.duration;
        source.current = player;
        player.connect(meter);
        meter.connect(ac.destination);
        if (canvas) {
          finishCapture.current = captureDemo(canvas, ac, meter, (blob) => {
            if (run.current !== token && run.current !== token + 1) return;
            if (blob)
              setClip({
                url: URL.createObjectURL(blob),
                extension: blob.type.includes("mp4") ? "mp4" : "webm",
              });
            else setNotice("Clip unavailable. Try another browser.");
          });
        }
        player.onended = () => {
          if (run.current === token) {
            finishCapture.current?.(true);
            finishCapture.current = null;
            setRecording(false);
            source.current = null;
            stop();
            setMode("idle");
          }
        };
        tour?.(ac, meter);
        start = ac.currentTime;
        player.start(start + (canvas || tour ? 5.4 : 0));
      }
      const samples = new Float32Array(meter.fftSize);
      const bins = new Uint8Array(meter.frequencyBinCount);
      function read() {
        if (token !== run.current) return;
        if (canvas || tour) {
          const t = ac.currentTime - start;
          const phase: VoiceState =
            t < 1.65
              ? "idle"
              : t < 3.5
                ? "listening"
                : t < 5.4
                  ? "processing"
                  : "speaking";
          if (scene !== phase) {
            scene = phase;
            setMode(scene);
          }
        }
        meter.getFloatTimeDomainData(samples);
        meter.getByteFrequencyData(bins);
        let power = 0;
        for (const v of samples) power += v * v;
        const rms = Math.sqrt(power / samples.length);
        const amplitude = Math.min(
          1,
          Math.max(0, (rms - 0.003) * (mic ? 10 : 6.8)),
        );
        const band = (lo: number, hi: number) => {
          const step = ac.sampleRate / meter.fftSize;
          let n = 0,
            sum = 0;
          for (
            let j = Math.ceil(lo / step);
            j <= Math.min(bins.length - 1, Math.floor(hi / step));
            j++
          ) {
            n++;
            sum += bins[j];
          }
          return (
            Math.min(1, sum / (Math.max(n, 1) * 170)) * Math.sqrt(amplitude)
          );
        };
        signal.current.elapsed = Math.max(
          0,
          ac.currentTime - start - (canvas || tour ? 5.4 : 0),
        );
        signal.current.duration = duration;
        signal.current.level = amplitude;
        signal.current.bass = band(70, 520);
        signal.current.presence = band(1150, 4800);
        frame.current = requestAnimationFrame(read);
      }
      read();
    } catch {
      if (run.current === token) {
        stop();
        setMode("idle");
        setListening(false);
        setRecording(false);
        setNotice(
          tour
            ? "Could not start walkthrough. Try Play without recording."
            : canvas
              ? "Recording unavailable. Try a WebM-capable browser."
              : mic
                ? "Microphone unavailable. Check browser permissions."
                : "Could not play that audio. Choose another file.",
        );
      }
    }
  }
  return {
    mode,
    notice,
    track,
    recording,
    clip,
    activate,
    signal,
    chooseFile,
    listening,
  };
}
