// Small local formant synthesizer. Generates a deliberately electronic system test.
// No microphone, cloud TTS, voice clone or recorded client audio.
import fs from "node:fs";

const rate = 24000,
  TAU = Math.PI * 2,
  pcm = [];
const formants = {
  S: [4800, 6900, 8300],
  Z: [3300, 5400, 7700],
  V: [290, 1300, 2800],
  IH: [390, 1970, 2550],
  EE: [265, 2180, 3020],
  AH: [640, 1260, 2510],
  AE: [750, 1770, 2420],
  AW: [620, 945, 2410],
  AY: [720, 1260, 2490],
  O: [470, 890, 2450],
  U: [370, 1100, 2450],
  EW: [280, 1650, 2470],
  M: [250, 1040, 2180],
  N: [250, 1620, 2490],
  NG: [250, 1810, 2820],
  L: [330, 1150, 2730],
  R: [390, 1220, 1550],
  T: [3550, 5200, 6800],
  K: [1300, 2310, 3700],
  D: [980, 2200, 3200],
  SH: [2000, 2900, 4500],
  F: [1400, 3300, 5200],
  P: [490, 1150, 2800],
  H: [510, 1820, 2700],
};
const words = [
  ["S", 130, 0.38],
  ["IH", 110, 1, 136],
  ["S", 90, 0.32],
  ["-", 33],
  ["T", 33, 0.35],
  ["AH", 90, 0.7, 116],
  ["M", 98, 0.65, 108],
  ["Z", 70, 0.31, 108],
  ["-", 120],
  ["AW", 149, 0.95, 139],
  ["N", 78, 0.59, 126],
  ["L", 85, 0.65, 119],
  ["AY", 145, 0.83, 110],
  ["IH", 70, 0.55, 103],
  ["N", 138, 0.58, 95],
  ["-", 530],
  ["V", 68, 0.35, 128],
  ["O", 133, 0.93, 133],
  ["IH", 83, 0.9, 121],
  ["S", 108, 0.37],
  ["-", 44],
  ["L", 75, 0.7, 118],
  ["IH", 111, 0.98, 118],
  ["NG", 65, 0.62, 115],
  ["-", 54],
  ["K", 42, 0.33],
  ["-", 94],
  ["AE", 132, 1, 127],
  ["-", 30],
  ["K", 41, 0.36],
  ["-", 25],
  ["T", 32, 0.42],
  ["IH", 134, 0.77, 104],
  ["V", 96, 0.38, 89],
  ["-", 520],
  ["R", 97, 0.67, 129],
  ["AE", 116, 1, 117],
  ["-", 41],
  ["D", 52, 0.32],
  ["EE", 186, 0.66, 97],
  ["-", 450],
];
let seed = 7812,
  phase = 0;
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};
const resonators = [0, 1, 2].map(() => [0, 0]);
for (let ix = 0; ix < words.length; ix++) {
  const [key, ms, gain, pitch = 114] = words[ix];
  const count = Math.round((ms * rate) / 1000);
  const f = formants[key],
    next = formants[words[ix + 1]?.[0]];
  const friction = /^(S|Z|T|K|F|H|SH|D|P)$/.test(key);
  const nasal = /^(M|N|NG)$/.test(key);
  for (let i = 0; i < count; i++) {
    if (!f) {
      pcm.push(0);
      continue;
    }
    const t = i / count;
    const env = Math.min(1, i / (rate * 0.008), (count - i) / (rate * 0.013));
    phase =
      (phase +
        (pitch / rate) *
          (1 - 0.05 * t + 0.012 * Math.sin(pcm.length * 0.0013))) %
      1;
    const voiced =
      Math.sin(TAU * phase) * 0.56 +
      Math.sin(phase * TAU * 2) * 0.19 +
      (phase - 0.5) * 0.85;
    const drive = friction
      ? noise() * (key === "Z" ? 0.32 : 1)
      : voiced + noise() * (key === "V" ? 0.19 : 0.021);
    let sum = 0;
    for (let k = 0; k < 3; k++) {
      const blend =
        !friction && next && next[0] < 850 ? Math.max(0, t - 0.51) * 1.78 : 0;
      const freq = f[k] + blend * ((next || f)[k] - f[k]);
      const bw = friction ? 620 : [87, 105, 170][k];
      const r = Math.exp((-Math.PI * bw) / rate);
      const m = resonators[k];
      const y =
        drive * (1 - r) +
        2 * r * Math.cos((TAU * freq) / rate) * m[0] -
        r * r * m[1];
      m[1] = m[0];
      m[0] = y;
      sum +=
        y * (friction ? 1 : [1, 0.85, 0.47][k]) * (nasal && k > 0 ? 0.22 : 1);
    }
    pcm.push(Math.tanh(sum * gain * (friction ? 2.8 : 1.55)) * env * 0.51);
  }
}
const wav = Buffer.alloc(44 + 2 * pcm.length);
wav.write("RIFF", 0);
wav.writeUInt32LE(wav.length - 8, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(pcm.length * 2, 40);
for (let i = 0; i < pcm.length; i++) {
  const out = pcm[i] + (pcm[i - 590] || 0) * 0.14 + (pcm[i - 1161] || 0) * 0.08;
  wav.writeInt16LE(Math.round(out * 32767), 44 + 2 * i);
}
fs.writeFileSync(new URL("../public/core-voice.wav", import.meta.url), wav);
console.log("Generated", pcm.length / rate, "s");
