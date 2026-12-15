// Run with:
//   node --experimental-strip-types --import ./src/lib/obstacle-map/test-resolve.mjs --test src/lib/routing/route-drawing.test.ts
/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { layoutRoutes } from './route-drawing';

const ROUTE = [
  { lat: 30.283, lng: -97.7395 },
  { lat: 30.288, lng: -97.7395 },
  { lat: 30.288, lng: -97.744 },
];

test('north is up and the route fits inside the padding', () => {
  const layout = layoutRoutes([ROUTE], 300, 200, 20);
  const [start, turn, end] = ROUTE.map(layout.project);
  assert.ok(turn.y < start.y, 'going north moves up');
  assert.ok(end.x < turn.x, 'going west moves left');
  for (const p of [start, turn, end]) {
    assert.ok(p.x >= 19.9 && p.x <= 280.1 && p.y >= 19.9 && p.y <= 180.1);
  }
});

test('segments keep the real turn: north leg vertical, west leg horizontal', () => {
  const layout = layoutRoutes([ROUTE], 300, 200, 20);
  const [north, west] = layout.segments(ROUTE);
  assert.ok(Math.abs(Math.abs(north.angleDeg) - 90) < 1);
  assert.ok(Math.abs(Math.abs(west.angleDeg) - 180) < 1);
  const a = layout.project(ROUTE[0]);
  const b = layout.project(ROUTE[1]);
  assert.ok(Math.abs(north.length - Math.hypot(b.x - a.x, b.y - a.y)) < 1e-6);
  assert.ok(Math.abs(north.left + north.length / 2 - (a.x + b.x) / 2) < 1e-6);
});
