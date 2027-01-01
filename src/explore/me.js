// "An arrow on the model and map showing where you currently are and what direction you're facing" (Andy, 2027-01-01). On Scilly that is the phone's own place and compass, once "Where am I?" has been pressed.
// Anywhere else the arrow on the map shows where the flying has got to, and there is none among the islands, as the reader looks out from that very spot.
import * as THREE from 'three';
import { Here } from './here.js';
import { Chart } from './map.js';

const BACK = 34, UP = 44; // m: where the eye is put to look at the arrow, steeply enough to see into a street
const LEFT = 200; // m: further from the arrow than that, the eye has been flown away and does not go along with it any more
const PRIVATE = 400; // m: an eye as near as that gives the reader's own place away
const SAID = 9000; // ms
const WHY = { none: 'This device cannot say where it is.', refused: 'This page is not allowed to see where you are. Allow location for it in your browser, then press again.', lost: 'Still looking for where you are. It is quickest outdoors.' };

const inks = (...c) => new THREE.Color().setRGB(...c, THREE.SRGBColorSpace).toArray();
// The arrow: pointed north and lying down, with a ridge along it, so that it can be read from low down too. 1 is from its middle to its point.
function arrowShape() {
  const tip = [0, 0, -1], left = [-0.72, 0, 0.8], right = [0.72, 0, 0.8], notch = [0, 0, 0.42], top = [0, 0.42, 0.3], light = inks(1, 0.45, 0.16), dark = inks(0.78, 0.25, 0.06), under = inks(0.5, 0.14, 0.03);
  const faces = [[tip, left, top, light], [tip, top, right, dark], [left, notch, top, dark], [notch, right, top, light], [tip, notch, left, under], [tip, right, notch, under]], g = new THREE.BufferGeometry(), at = [], colour = [];
  for (const [a, b, c, k] of faces) { at.push(...a, ...b, ...c); colour.push(...k, ...k, ...k); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); return g;
}
function dotShape() { const g = new THREE.SphereGeometry(0.5, 24, 12), n = g.getAttribute('normal'), c = []; for (let i = 0; i < n.count; i++) { const s = 0.78 + 0.22 * n.getY(i); c.push(...inks(0.98 * s, 0.4 * s, 0.14 * s)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }

export class Me {
  // root: what the map goes into. over: the scene drawn after the sea (world's sea.over), so that haze and night leave the arrow alone. ground(x, z): the top of the land or the water.
  constructor({ root, fly, over, heights, ground }) {
    Object.assign(this, { fly, heights, ground, follow: false, last: null, at: null, shown: null });
    this.chart = new Chart({ root, heights }); this.button = document.getElementById('m-me'); this.words = document.getElementById('m-say');
    this.here = new Here({ changed: () => this.changed(), failed: (why) => { this.say(WHY[why]); this.mark(); } });
    const group = this.group = new THREE.Group(); group.visible = false; group.name = 'where you are';
    const both = (shape) => { const g = new THREE.Group(); for (const hidden of [true, false]) { // through a house or a hill it is there still, but fainter
      const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide, ...(hidden && { transparent: true, opacity: 0.6, depthWrite: false, depthFunc: THREE.GreaterDepth }) })); m.renderOrder = hidden ? 1 : 2; g.add(m);
    } group.add(g); return g; };
    this.arrow = both(arrowShape()); this.dot = both(dotShape()); over.add(group);
    this.button.onclick = () => this.press();
  }

  say(text) { this.words.textContent = text; clearTimeout(this.quiet); this.quiet = setTimeout(() => { this.words.textContent = ''; }, SAID); }
  mark() { const t = !this.here.on ? 'Where am I?' : !this.at ? 'Finding you…' : this.follow ? 'Stop showing me' : 'Back to me'; if (this.button.textContent !== t) this.button.textContent = t; }

  press() {
    const { here } = this;
    if (!here.on) { this.say(''); here.start(); } else if (!this.at || this.follow) this.stop(); else this.go();
    this.mark();
  }
  stop() { this.here.stop(); this.at = null; this.follow = this.group.visible = false; }

  changed() {
    const { here, heights: h } = this, p = here.place, first = !this.at;
    if (p.x < h.x0 || p.z < h.z0 || p.x > h.x0 + h.size || p.z > h.z0 + h.size) { this.stop(); this.mark(); this.say('You are not on Scilly just now, so the arrow on the map shows where you are flying.'); return; }
    this.last = p;
    if (!first) { if (this.follow && !this.faced && here.bearing !== null) this.go(); return; } // the compass came after the place
    this.at = { x: p.x, y: this.ground(p.x, p.z), z: p.z }; this.go(); this.mark();
    this.say(`You are here, to within ${Math.max(1, Math.round(p.within))} m.${here.compass ? '' : ' No compass so far, so the dot cannot say which way you face.'}`);
  }

  // Puts the eye behind the arrow and above it, looking the way the reader faces.
  go() {
    const { at, fly, here } = this, yaw = here.bearing === null ? fly.yaw : (-here.bearing * Math.PI) / 180;
    fly.begin([at.x + Math.sin(yaw) * BACK, at.y + UP, at.z + Math.cos(yaw) * BACK, yaw, -Math.atan2(UP, BACK)]); this.follow = true; this.faced = here.bearing !== null; this.chart.open(false);
  }

  // Every frame, before the eye is moved.
  update(dt) {
    const { at, here, fly, group } = this, eye = fly.camera.position;
    if (at) {
      const p = here.place, by = 1 - Math.exp(-dt * 3), dx = (p.x - at.x) * by, dz = (p.z - at.z) * by, dy = (this.ground(p.x, p.z) - at.y) * by;
      at.x += dx; at.y += dy; at.z += dz; if (this.follow) { eye.x += dx; eye.y += dy; eye.z += dz; if (Math.hypot(eye.x - at.x, eye.z - at.z) > LEFT) this.follow = false; this.mark(); }
      const size = Math.max(1.5, Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) * 0.05); // as large on the screen from near and far, so that it can be found
      group.visible = true; group.position.set(at.x, at.y + 0.6 + size * 0.5, at.z); group.scale.setScalar(size);
      this.arrow.visible = here.bearing !== null; this.dot.visible = !this.arrow.visible; if (this.arrow.visible) group.rotation.y = (-here.bearing * Math.PI) / 180;
    }
  }
  // Every frame, once it has.
  moved() {
    const { at, here, fly } = this, p = fly.camera.position, eye = { x: p.x, z: p.z, bearing: (-fly.yaw * 180) / Math.PI }, me = at && { ...at, bearing: here.bearing, within: here.place.within };
    this.chart.draw(eye, me, this.follow ? me : eye);
  }

  // Whether what is in view says where the reader is. Such a view is kept out of the address, which a reload sends to where the page comes from.
  gives(eye) { return !!this.last && Math.hypot(eye.x - this.last.x, eye.z - this.last.z) < PRIVATE; }
}
