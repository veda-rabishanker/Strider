// In-memory ObstacleMap. Used until the Supabase backend is configured, and in tests.
// It keeps everything on this one phone, so "report on phone A, see it on phone B"
// needs the real backend.

import {
  applyConfirm,
  applySighting,
  type ObstacleRecord,
  queryAlongRoute,
  queryInBounds,
  queryNear,
  validateSighting,
} from './rules';
import {
  type Bounds,
  type LatLng,
  type MappedObstacle,
  type ObstacleMap,
  type ObstacleSighting,
  RejectedSightingError,
  type RouteObstacle,
} from './types';

export type FakeObstacleMapOptions = {
  /** Clock override for tests. */
  now?: () => number;
};

export class FakeObstacleMap implements ObstacleMap {
  private records: ObstacleRecord[] = [];
  private nextId = 1;
  private readonly now: () => number;

  constructor({ now = Date.now }: FakeObstacleMapOptions = {}) {
    this.now = now;
  }

  async reportSighting(s: ObstacleSighting): Promise<{ obstacleId: string; merged: boolean }> {
    const nowMs = this.now();
    const reason = validateSighting(s, nowMs);
    if (reason) throw new RejectedSightingError(reason);
    const result = applySighting(this.records, s, nowMs, () => this.newId());
    this.records = result.records;
    return { obstacleId: result.obstacleId, merged: result.merged };
  }

  async obstaclesNear(center: LatLng, radiusM: number): Promise<MappedObstacle[]> {
    return queryNear(this.records, center, radiusM, this.now());
  }

  async obstaclesInBounds(bounds: Bounds): Promise<MappedObstacle[]> {
    return queryInBounds(this.records, bounds, this.now());
  }

  async obstaclesAlongRoute(route: LatLng[], corridorM: number): Promise<RouteObstacle[]> {
    return queryAlongRoute(this.records, route, corridorM, this.now());
  }

  async confirm(obstacleId: string, stillThere: boolean, deviceId: string): Promise<void> {
    const result = applyConfirm(this.records, obstacleId, stillThere, deviceId, this.now());
    if (!result.found) throw new Error(`No obstacle with id ${obstacleId}`);
    this.records = result.records;
  }

  private newId(): string {
    return `fake-${this.nextId++}`;
  }
}

export function createFakeObstacleMap(options?: FakeObstacleMapOptions): ObstacleMap {
  return new FakeObstacleMap(options);
}
