import test from 'node:test';
import assert from 'node:assert/strict';
import { histories } from '../../data/tools/histories.mjs';
import { pageHtml, statements } from '../src/explore/history-page.js';

const { sources, chapters, places } = histories(), told = [...chapters, ...places];

test('every history makes a whole page', () => {
  assert.ok(told.length > 30);
  for (const p of told) { assert.ok(statements(p).every((s) => s.from?.length), p.id); const html = pageHtml(p, sources, told); assert.ok(!/undefined|\[object/.test(html), p.id); }
});
