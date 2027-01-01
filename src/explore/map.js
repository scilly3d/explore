// The map in the corner: the islands from above, north up, and an arrow on it. Small, it goes along with the arrow; pressed, it shows all of Scilly.
// It is drawn from the heights that the land is built from, so it has nothing to fetch.
const AREA = { x0: -9800, z0: -8480, x1: 5200, z1: 5040 }; // all of Scilly, from the Bishop to the Eastern Isles
const WIDE = 4000; // m across, small
const HIGH_WATER = 2.5, LOW_WATER = -2.5; // m from mean sea level, spring tides: between them the map has sand
const NAMES = [['St Mary’s', 1750, -1500, 1], ['Tresco', -900, -5000, 1], ['Bryher', -2250, -5150, 1], ['St Martin’s', 3000, -5750, 1], ['St Agnes', -2150, 1900, 1], ['Samson', -2350, -2450], ['Annet', -3750, 1250], ['Gugh', -1050, 1650], ['St Helen’s', -100, -7000], ['Teän', 850, -6500], ['Eastern Isles', 4150, -4500], ['Western Rocks', -6200, 3700], ['Bishop Rock', -9000, 3250]];
const SEA = '#1d5570';

// Which dots the sea can reach at high water: low ground behind a bank, as round Tresco's pools, is no beach.
function reached(low, w, h) {
  const wet = new Uint8Array(w * h), todo = new Int32Array(w * h); let n = 0;
  const go = (k) => { if (!wet[k] && low(k)) { wet[k] = 1; todo[n++] = k; } };
  go(0); while (n) { const k = todo[--n], i = k % w; if (i) go(k - 1); if (i < w - 1) go(k + 1); if (k >= w) go(k - w); if (k < w * (h - 1)) go(k + w); }
  return wet;
}

// The islands as a picture, one dot for every 8 m.
function paint({ x0, z0, base, nBase, baseMap, step }) {
  const i0 = (AREA.x0 - x0) / base, j0 = (AREA.z0 - z0) / base, w = (AREA.x1 - AREA.x0) / base, h = (AREA.z1 - AREA.z0) / base;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), image = g.createImageData(w, h), d = image.data, at = (o) => (j0 + Math.floor(o / w)) * nBase + i0 + (o % w), wet = reached((o) => baseMap[at(o)] * step <= HIGH_WATER, w, h);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
    const k = (j0 + j) * nBase + i0 + i, y = baseMap[k] * step; let r, gr, b;
    if (!wet[o / 4]) { const lit = 1 + Math.max(-0.35, Math.min(0.35, (baseMap[k + nBase + 1] - baseMap[k - nBase - 1]) * step * 0.035)); [r, gr, b] = [126 * lit, 150 * lit, 92 * lit]; } // lit from the north-west, as maps are
    else if (y > LOW_WATER) [r, gr, b] = [222, 207, 165];
    else { const s = Math.max(0, 1 + (y - LOW_WATER) / 12); [r, gr, b] = [29 + 50 * s, 85 + 65 * s, 112 + 52 * s]; } // paler where it is shallow
    d[o] = r; d[o + 1] = gr; d[o + 2] = b; d[o + 3] = 255;
  }
  g.putImageData(image, 0, 0); return c;
}

const HTML = `<style>
#m-box { position: fixed; top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); display: flex; flex-direction: column; align-items: flex-end; gap: 8px; pointer-events: none; } #m-box > * { pointer-events: auto; }
#around #m-map { width: 168px; height: 168px; min-height: 0; padding: 0; overflow: hidden; border-radius: 14px; background: ${SEA}; backdrop-filter: none; } #m-map canvas { display: block; width: 100%; height: 100%; }
#m-box.all { z-index: 4; } #around .all #m-map { width: min(calc(100vw - 24px), calc((100vh - 90px) * 1.11), 980px); height: auto; aspect-ratio: 1.11; }
#m-say { max-width: 250px; margin: 0; padding: 8px 12px; border-radius: 12px; background: rgba(12, 28, 42, .82); font-size: 14px; line-height: 1.35; } #m-say:empty { display: none; }
#around:has(#h-page:not([hidden])) #m-box { right: calc(max(12px, env(safe-area-inset-right)) + 446px); } #around:has(#h-page:not([hidden])) #m-box.all { right: max(12px, env(safe-area-inset-right)); }
@media (max-width: 900px) { #around:has(#h-page:not([hidden])) #m-box { display: none; } }
@media (max-width: 760px) { #around #m-map { width: 116px; height: 116px; } #around:has(#a-menu:not([hidden])) #m-box { display: none; } }
@media (max-height: 460px) { #around #m-map { width: 112px; height: 112px; } #m-box:not(.all) { flex-direction: row-reverse; align-items: flex-start; } }
body:has(#m-box.all) :is(#btn-sound, #btn-photo) { display: none; }
</style><div id="m-box"><button id="m-map" type="button" aria-expanded="false"><canvas></canvas></button><button id="m-me" type="button" class="small">Where am I?</button><p id="m-say" role="status"></p></div>`;

export class Chart {
  // root: what it goes into. heights: world's scilly/heights.js.
  constructor({ root, heights }) {
    root.insertAdjacentHTML('beforeend', HTML); this.heights = heights; this.all = false; this.was = ''; this.picture = null;
    this.box = document.getElementById('m-box'); this.button = document.getElementById('m-map'); this.canvas = this.button.firstElementChild;
    const fits = () => { this.w = this.button.clientWidth; this.h = this.button.clientHeight; }; fits(); new ResizeObserver(fits).observe(this.button); // asked every frame, they had the browser lay the page out again each time
    this.button.onclick = () => this.open(!this.all); this.open(false);
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && this.all) this.open(false); });
    document.fonts?.ready.then(() => { this.was = ''; }); // the names, once their lettering is here
  }

  open(all) { this.all = all; this.box.classList.toggle('all', all); this.button.setAttribute('aria-expanded', all); this.button.title = all ? 'Make the map small again' : 'See all of Scilly'; this.button.setAttribute('aria-label', `Map. ${this.button.title}`); }

  // eye: { x, z, bearing }, what is in view from where. me: { x, z, bearing or null, within } or null: where the reader stands. The arrow is theirs when they are on Scilly, and the eye's when they are not.
  // middle: which of the two the small map goes along with.
  draw(eye, me, middle = eye) {
    const { canvas, all, w, h } = this; if (!w) return; // put away
    const dpr = Math.min(3, window.devicePixelRatio || 1), k = all ? w / (AREA.x1 - AREA.x0) : w / WIDE, f = (p) => (p ? [p.x * k, p.z * k, p.bearing ?? -999, (p.within ?? 0) * k].map((v) => Math.round(v * 2)) : '');
    const now = [w, h, dpr, all, f(eye), f(me), f(middle)].join(); if (now === this.was) return; this.was = now;
    this.picture ??= paint(this.heights);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const g = canvas.getContext('2d'), cx = all ? (AREA.x0 + AREA.x1) / 2 : middle.x, cz = all ? (AREA.z0 + AREA.z1) / 2 : middle.z, X = (x) => w / 2 + (x - cx) * k, Z = (z) => h / 2 + (z - cz) * k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = SEA; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high';
    g.drawImage(this.picture, X(AREA.x0), Z(AREA.z0), (AREA.x1 - AREA.x0) * k, (AREA.z1 - AREA.z0) * k);
    if (all) {
      const big = w > 600; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(247, 244, 236, .85)'; g.fillStyle = '#14222d';
      for (const [name, x0, z, main] of NAMES) { if (!main && !big) continue; const x = !big && name === 'Bryher' ? x0 - 1300 : x0; g.font = `600 ${main ? (big ? 17 : 13) : 13}px Barlow, sans-serif`; g.strokeText(name, X(x), Z(z)); g.fillText(name, X(x), Z(z)); }
    }
    if (me) { this.cone(g, X(eye.x), Z(eye.z), eye.bearing); g.beginPath(); g.arc(X(me.x), Z(me.z), me.within * k, 0, 7); g.fillStyle = 'rgba(226, 86, 27, .18)'; g.fill(); }
    const a = me ?? eye; this.arrow(g, Math.min(w - 12, Math.max(12, X(a.x))), Math.min(h - 12, Math.max(12, Z(a.z))), a.bearing); // at the edge when it is off the map
    g.font = '700 13px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(12, 28, 42, .7)'; g.fillStyle = '#fff'; g.strokeText('N', 14, 22); g.fillText('N', 14, 22); g.beginPath(); g.moveTo(14, 5); g.lineTo(18, 13); g.lineTo(10, 13); g.fill();
  }

  arrow(g, x, y, bearing) {
    g.save(); g.translate(x, y); g.beginPath();
    if (bearing === null) g.arc(0, 0, 7, 0, 7); // it is not known which way they face
    else { g.rotate((bearing * Math.PI) / 180); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); }
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#e2561b'; g.fill(); g.restore();
  }

  // What the picture on the screen looks at, when the arrow is the reader's own.
  cone(g, x, y, bearing) {
    const a = ((bearing - 90) * Math.PI) / 180; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 30, a - 0.5, a + 0.5); g.closePath(); g.fillStyle = 'rgba(255, 255, 255, .45)'; g.fill();
    g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fillStyle = '#fff'; g.fill();
  }
}
