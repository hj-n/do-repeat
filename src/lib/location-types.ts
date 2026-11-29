import type { Coordinates } from './geo';

export type LocationResult =
  | { ok: true; coords: Coordinates; accuracy: number | null; mocked: boolean }
  | { ok: false; reason: 'denied' | 'unavailable' };

/** What we could learn about a spot: a building or place name, and a street address */
export type PlaceInfo = { name?: string; address?: string };

/** register: saving a spot / verify: checking in */
export type LocationPurpose = 'register' | 'verify';
