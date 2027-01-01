import test from 'node:test';
import assert from 'node:assert/strict';
import { facing, fromLatLon, magnetic } from '../src/explore/here.js';

const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test('latitude and longitude come out where Ordnance Survey puts them', () => {
  // By OSTN15, worked out with PROJ.
  for (const [lat, lon, x, z] of [[49.966271, -6.295985, 2045.394, -6193.772], [49.9146, -6.3157, 300.538, -532.932]]) { const p = fromLatLon(lat, lon); near(p.x, x, 0.06); near(p.z, z, 0.06); }
});

test('the way one faces is the same however the phone is held', () => {
  const same = (a, b) => near(Math.abs(((a - b + 540) % 360) - 180), 0, 1e-6);
  for (const to of [0, 75, 190, 300]) {
    for (const beta of [0, 30, 60, 90]) same(facing(360 - to, beta, 0), to); // flat in the hand to upright
    same(facing(360 - to + 90, 0, -40, 90), to); // on its left side, tilted towards the reader
    same(facing(360 - to - 90, 0, 40, 270), to); // and on its right side
  }
  near(magnetic(2027), 2.61, 0.01);
});
