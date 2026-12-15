// Run with:
//   node --experimental-strip-types --import ./src/lib/obstacle-map/test-resolve.mjs --test src/lib/obstacle-map/fake.test.ts
/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { FakeObstacleMap } from './fake';
import { type ObstacleSighting, RejectedSightingError } from './types';

const T0 = Date.parse('2026-12-01T15:00:00Z');

function sighting(over: Partial<ObstacleSighting> = {}): ObstacleSighting {
  return {
    kind: 'pole',
    label: 'Sign post',
    location: { lat: 30.29, lng: -97.74 },
    accuracyM: 5,
    confidence: 0.9,
    seenAt: new Date(T0).toISOString(),
    deviceId: 'phone-a',
    source: 'manual',
    ...over,
  };
}

describe('FakeObstacleMap', () => {
  test('starts empty so local development never shows fabricated alerts', async () => {
    const map = new FakeObstacleMap({ now: () => T0 });
    assert.equal((await map.obstaclesNear({ lat: 30.29, lng: -97.74 }, 1_000)).length, 0);
  });

  test('report, merge, confirm and query round trip', async () => {
    let now = T0;
    const map = new FakeObstacleMap({ now: () => now });
    const first = await map.reportSighting(sighting());
    assert.equal(first.merged, false);
    const second = await map.reportSighting(sighting({ deviceId: 'phone-b' }));
    assert.deepEqual(second, { obstacleId: first.obstacleId, merged: true });

    const [o] = await map.obstaclesNear({ lat: 30.29, lng: -97.74 }, 50);
    assert.equal(o.status, 'confirmed');
    assert.equal(o.reporters, 2);

    now += 60_000; // "not there" has to come after the last sighting
    await map.confirm(o.id, false, 'phone-c');
    await map.confirm(o.id, false, 'phone-d');
    assert.equal((await map.obstaclesNear({ lat: 30.29, lng: -97.74 }, 50)).length, 0);
  });

  test('rejects bad reports with a reason', async () => {
    const map = new FakeObstacleMap({ now: () => T0 });
    await assert.rejects(map.reportSighting(sighting({ accuracyM: 50 })), (e: unknown) => {
      assert.ok(e instanceof RejectedSightingError);
      assert.equal(e.reason, 'accuracy');
      return true;
    });
  });

  test('confirm on an unknown id throws', async () => {
    const map = new FakeObstacleMap({ now: () => T0 });
    await assert.rejects(map.confirm('nope', true, 'phone-a'));
  });
});
