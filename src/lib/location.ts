import * as Location from 'expo-location';

import type { Coordinates } from './geo';
import type { LocationPurpose, LocationResult, PlaceInfo } from './location-types';

/** On a phone we use real GPS. (The web preview uses location.web.ts instead.) */
export const isSimulatedLocation = false;

const TIMEOUT_MS = 15_000;
const LAST_KNOWN_MAX_AGE_MS = 2 * 60_000;

export async function getCurrentPosition(_purpose: LocationPurpose): Promise<LocationResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { ok: false, reason: 'denied' };

  try {
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
    ]);
    // Indoors a fresh fix can take long; fall back to a recent one.
    const fix =
      position ?? (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }));
    if (!fix) return { ok: false, reason: 'unavailable' };
    return {
      ok: true,
      coords: { latitude: fix.coords.latitude, longitude: fix.coords.longitude },
      accuracy: fix.coords.accuracy ?? null,
      mocked: fix.mocked === true,
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/**
 * Building name and address for a spot (reverse geocoding, iOS/Android).
 * Returns null when the phone can't tell.
 */
export async function describePlace(coords: Coordinates): Promise<PlaceInfo | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (!place) return null;
    const streetLine = [place.street, place.streetNumber].filter(Boolean).join(' ');
    const address =
      place.formattedAddress ??
      ([place.region, place.city, place.district, streetLine].filter(Boolean).join(' ') || undefined);
    // `name` is often just the street address; only treat it as a building name when it differs
    const name = place.name && place.name !== streetLine && place.name !== place.streetNumber ? place.name : undefined;
    return name || address ? { name, address } : null;
  } catch {
    return null;
  }
}
