// Where the phone is and which way it points, in the islands' own axes. It knows nothing of the page, so that anything which wants to know where its reader stands can use it.
// None of it is stored or sent: it goes to whoever made the Here, in this page, and nowhere else.

// Latitude and longitude (WGS84, degrees) to the islands' x and z (world's app/grid.js). Ordnance Survey's own transformation, OSTN15, fitted over the islands
// (49.83 to 50.02 north, 6.20 to 6.48 west) to within 5 cm. It is no good anywhere else, except for telling that it is somewhere else.
const LAT = 49.94, LON = -6.31;
export function fromLatLon(lat, lon) {
  const a = lat - LAT, b = lon - LON, sum = ([c, ca, cb, aa, ab, bb]) => c + ca * a + cb * b + aa * a * a + ab * a * b + bb * b * b;
  return { x: sum([872.33, 6409.725, 71722.835, 43.5449, -1494.21, 9.53966]), z: sum([-3332.093, -111131.881, 4136.669, 0.361503, -22.9952, -482.597]) };
}

// Bearings in the islands are from grid north. At Scilly true north lies 3.3° to the right of that, and magnetic north a little to the left of true north:
// 0.69° at the start of 2027, and less by 0.18° a year (World Magnetic Model 2025).
export const TRUE = 3.3, magnetic = (year) => TRUE - 0.69 + 0.18 * (year - 2027);

const RAD = Math.PI / 180, turn = (d) => ((d % 360) + 360) % 360;

// The way somebody holding the phone faces, in degrees from the north its compass goes by; or null where it cannot be told. alpha, beta, gamma: as a deviceorientation event has them.
// screen: how far the picture is turned on the phone, in degrees. Held flat, that is the way the top of the picture points; held up, it is the way the camera on the back looks; and in between both agree.
export function facing(alpha, beta, gamma, screen = 0) {
  const a = alpha * RAD, b = beta * RAD, g = gamma * RAD, s = screen * RAD;
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g)];
  const right = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg], top = [-sa * cb, ca * cb], back = [-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg)]; // each as east, north
  const e = Math.sin(s) * right[0] + Math.cos(s) * top[0] + back[0], n = Math.sin(s) * right[1] + Math.cos(s) * top[1] + back[1];
  return Math.hypot(e, n) < 0.05 ? null : turn(Math.atan2(e, n) / RAD);
}

const SMOOTH = 0.25; // s: a phone's compass shivers
const WALKING = 0.7; // m/s: slower than that, the way somebody goes says nothing of the way they face

export class Here {
  // changed(here): there is a new place or bearing. failed(why): 'none' (this device cannot say), 'refused' or 'lost' (no place found so far; it goes on looking).
  constructor({ changed = () => {}, failed = () => {} } = {}) {
    Object.assign(this, { changed, failed, on: false, place: null, bearing: null, compass: false, watch: null });
    this.turned = (e) => this.point(e);
  }

  // It has to be called from a press, as an iPhone asks about the compass only then.
  start() {
    if (this.on) return; if (!navigator.geolocation) { this.failed('none'); return; }
    this.on = true; const Turn = window.DeviceOrientationEvent, name = this.event = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    const listen = () => { if (this.on) window.addEventListener(name, this.turned); }; listen();
    Turn?.requestPermission?.(true).then(listen).catch((e) => console.warn('no compass:', e.message)); // some send nothing to whoever listened before they were allowed to: listening again does no harm
    this.watch = navigator.geolocation.watchPosition(({ coords: c }) => {
      if (!this.on) return;
      this.place = { ...fromLatLon(c.latitude, c.longitude), within: c.accuracy }; // m: as likely as not (95%) no further off than that
      if (!this.compass) this.bearing = c.speed > WALKING && Number.isFinite(c.heading) ? turn(c.heading + TRUE) : null;
      this.changed(this);
    }, (e) => { if (!this.on) return; if (e.code === 1) { this.stop(); this.failed('refused'); } else if (!this.place) this.failed('lost'); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 2000 });
  }

  stop() {
    if (!this.on) return; this.on = this.compass = false; this.place = this.bearing = this.at = null;
    navigator.geolocation.clearWatch(this.watch); window.removeEventListener(this.event, this.turned);
  }

  point(e) {
    const screen = window.screen.orientation?.angle ?? window.orientation ?? 0; let to = null;
    if (Number.isFinite(e.webkitCompassHeading)) { if (e.webkitCompassAccuracy >= 0) to = e.webkitCompassHeading + screen; } // an iPhone: its alpha is not from north
    else if (e.absolute && e.alpha !== null) to = facing(e.alpha, e.beta, e.gamma, screen);
    if (to === null) return;
    to = turn(to + magnetic(new Date().getFullYear()));
    const now = e.timeStamp / 1000, by = this.compass ? 1 - Math.exp(-Math.max(0, now - this.at) / SMOOTH) : 1, off = this.compass ? turn(to - this.bearing + 180) - 180 : 0;
    this.bearing = this.compass ? turn(this.bearing + off * by) : to; this.compass = true; this.at = now; if (this.place) this.changed(this);
  }
}
