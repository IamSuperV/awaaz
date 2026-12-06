// Pitch detection (YIN) + feature extraction. Pure functions, no DOM.
export const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const hzToMidi = (hz) => 69 + 12 * Math.log2(hz / 440);
export const midiToName = (m) => { const r = Math.round(m); return NOTE_NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); };

// YIN: returns f0 in Hz or 0 if unvoiced.
export function yin(buf, sampleRate, fmin = 70, fmax = 1000, thresh = 0.15) {
  const tauMin = Math.floor(sampleRate / fmax), tauMax = Math.min(Math.floor(sampleRate / fmin), buf.length >> 1);
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < tauMax; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  let run = 0; const cm = new Float32Array(tauMax + 1); cm[0] = 1;
  for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; cm[tau] = d[tau] * tau / (run || 1); }
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (cm[t] < thresh) { while (t + 1 < tauMax && cm[t + 1] < cm[t]) t++; tau = t; break; }
  }
  if (tau < 0) return 0;
  const a = cm[tau - 1] ?? cm[tau], b = cm[tau], c = cm[tau + 1] ?? cm[tau];
  const den = a + c - 2 * b;
  const shift = den ? (a - c) / (2 * den) : 0;
  return sampleRate / (tau + shift);
}

// Run over a whole recording. Returns per-frame track [{t, hz, rms}].
export function analyzeTrack(samples, sampleRate, frame = 2048, hop = 512) {
  const track = [];
  for (let i = 0; i + frame <= samples.length; i += hop) {
    const f = samples.subarray(i, i + frame);
    let e = 0; for (let k = 0; k < f.length; k++) e += f[k] * f[k];
    const rms = Math.sqrt(e / f.length);
    const hz = rms > 0.01 ? yin(f, sampleRate) : 0;
    track.push({ t: i / sampleRate, hz, rms });
  }
  return track;
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

// Summarise a track into features used for voice type + archetype.
export function features(track) {
  const voiced = track.filter(p => p.hz > 0);
  if (voiced.length < 15) return null; // not enough singing
  // Smooth with a 5-frame median to kill octave glitches.
  const midi = voiced.map(p => hzToMidi(p.hz));
  const sm = midi.map((_, i) => median(midi.slice(Math.max(0, i - 2), i + 3)));
  const sorted = [...sm].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)], hi = sorted[Math.floor(sorted.length * 0.95)];
  const med = median(sm);
  // Stability: mean deviation (cents) from nearest semitone.
  const dev = sm.reduce((s, m) => s + Math.abs(m - Math.round(m)), 0) / sm.length * 100;
  // Note changes per second (rap/speech-like = many small fast changes, flat melodic span).
  let changes = 0; for (let i = 1; i < sm.length; i++) if (Math.round(sm[i]) !== Math.round(sm[i - 1])) changes++;
  const dur = track.length ? track[track.length - 1].t - track[0].t : 1;
  const rmsV = voiced.map(p => p.rms), meanRms = rmsV.reduce((a, b) => a + b, 0) / rmsV.length;
  const rmsVar = Math.sqrt(rmsV.reduce((s, r) => s + (r - meanRms) ** 2, 0) / rmsV.length) / (meanRms || 1);
  return {
    lowMidi: lo, highMidi: hi, medianMidi: med, rangeSemis: Math.round(hi - lo),
    centsDev: dev, changesPerSec: changes / dur, loudness: meanRms, dynamics: rmsVar,
    voicedRatio: voiced.length / track.length,
  };
}
