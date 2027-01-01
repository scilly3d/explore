import test from 'node:test';
import assert from 'node:assert/strict';
import { levelAt, tideWords } from '../src/explore/scenes.js';

test('the tide scene runs from the lowest to the highest on record, and only up', () => {
  assert.ok(Math.abs(levelAt(0) + 3.31) < 1e-9 && Math.abs(levelAt(1) - 3.25) < 1e-9);
  for (let u = 0.01; u <= 1; u += 0.01) assert.ok(levelAt(u) > levelAt(u - 0.01));
  assert.match(tideWords(levelAt(0)).small, /lowest.*20 March 2007/); assert.match(tideWords(levelAt(1)).small, /highest.*30 March 2006/);
  assert.equal(tideWords(1.234).big, '1.23 m above mean sea level'); assert.equal(tideWords(-0.001).big, 'Mean sea level');
});
