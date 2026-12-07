// Draws the shareable 1080x1920 card onto a canvas.
export const WATERMARK = 'Awaaz  •  scan your voice';
export function drawCard(canvas, r) {
  canvas.width = 1080; canvas.height = 1920;
  const c = canvas.getContext('2d');
  const g = c.createLinearGradient(0, 0, 1080, 1920);
  g.addColorStop(0, r.arche.colors[0]); g.addColorStop(1, r.arche.colors[1]);
  c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  c.textAlign = 'center'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 12;
  c.font = '600 48px system-ui, sans-serif'; c.fillText('MY VOICE CLIP', 540, 300);
  c.font = '800 130px system-ui, sans-serif';
  wrap(c, r.arche.name, 540, 520, 940, 140);
  c.font = '400 52px system-ui, sans-serif'; wrap(c, r.arche.line, 540, 900, 880, 66);
  c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,.28)'; round(c, 90, 1130, 900, 420, 40); c.fill();
  c.fillStyle = '#fff'; c.font = '600 36px system-ui, sans-serif';
  c.fillText('RANGE IN THIS CLIP', 270, 1230); c.fillText('NOTE STABILITY', 810, 1230);
  c.font = '800 84px system-ui, sans-serif';
  c.fillText(`${r.low}\u2013${r.high}`, 270, 1330); c.fillText(`${r.accuracy}%`, 810, 1330);
  c.font = '500 44px system-ui, sans-serif';
  c.fillText(`${r.semis} semitones`, 270, 1400); c.fillText('vs nearest note', 810, 1400);
  c.font = '600 46px system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,.9)';
  c.fillText(WATERMARK, 540, 1800);
}
function wrap(c, text, x, y, maxW, lh) {
  let line = '', yy = y;
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (c.measureText(t).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = t;
  }
  c.fillText(line, x, yy);
}
function round(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
