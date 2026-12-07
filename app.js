import { analyzeTrack, features } from './pitch.js';
import { buildResult } from './classify.js';
import { drawCard } from './card.js';

const $ = (id) => document.getElementById(id);
const SECONDS = 10;
let result = null;

async function record() {
  $('rec').disabled = true; $('msg').textContent = 'Recording now. Sing or hum anything.';
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const ctx = new AudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks = [];
  proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  src.connect(proc); proc.connect(ctx.destination);
  const stop = startWave(ctx, src);
  $('rec').textContent = 'Recording…';
  for (let s = SECONDS; s > 0; s--) { $('count').textContent = s; await new Promise(r => setTimeout(r, 1000)); }
  stop(); $('rec').textContent = 'Start scan';
  stream.getTracks().forEach(t => t.stop()); proc.disconnect(); src.disconnect();
  const sr = ctx.sampleRate; await ctx.close();
  const samples = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0; for (const c of chunks) { samples.set(c, o); o += c.length; }
  $('count').textContent = ''; $('msg').textContent = 'Analysing…';
  await new Promise(r => setTimeout(r, 30));
  finish(analyzeTrack(samples, sr));
}

// Live mic-level bars so it is obvious audio is being captured.
function startWave(ctx, src) {
  const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
  const cv = $('wave'); cv.hidden = false; const g = cv.getContext('2d');
  const data = new Uint8Array(an.fftSize); let raf, hist = new Array(32).fill(0);
  const draw = () => {
    an.getByteTimeDomainData(data);
    let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
    hist.push(Math.min(1, peak * 1.6)); hist.shift();
    g.clearRect(0, 0, cv.width, cv.height);
    const w = cv.width / hist.length;
    hist.forEach((v, i) => {
      const h = Math.max(6, v * cv.height); g.fillStyle = '#ff6b6b';
      g.beginPath(); g.roundRect(i * w + 2, (cv.height - h) / 2, w - 4, h, 4); g.fill();
    });
    raf = requestAnimationFrame(draw);
  };
  draw();
  return () => { cancelAnimationFrame(raf); cv.hidden = true; };
}

function finish(track) {
  const f = features(track);
  $('rec').disabled = false;
  if (!f) { $('msg').textContent = 'Could not hear a clear pitch. Try humming louder, closer to the mic.'; return; }
  result = buildResult(f); window.__result = result;
  $('msg').textContent = '';
  $('home').hidden = true; $('res').hidden = false;
  $('arche').textContent = result.arche.name; $('line').textContent = result.arche.line;
  $('range').textContent = `${result.low} – ${result.high} (${result.semis} semitones)`;
  $('acc').textContent = result.accuracy + '%';
  drawCard($('card'), result);
}

async function share() {
  const blob = await new Promise(r => $('card').toBlob(r, 'image/png'));
  const file = new File([blob], 'my-voice.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], text: 'Scan your voice on Awaaz' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-voice.png'; a.click();
}

$('rec').onclick = () => record().catch(e => { $('rec').disabled = false; $('msg').textContent = 'Mic error: ' + e.message; });
$('share').onclick = share;
$('again').onclick = () => { $('res').hidden = true; $('home').hidden = false; };
// Test hook: analyse a decoded audio file instead of the mic.
window.__analyzeBuffer = (samples, sr) => finish(analyzeTrack(Float32Array.from(samples), sr));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
