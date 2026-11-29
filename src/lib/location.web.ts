import { create } from 'zustand';

import { offsetNorth, type Coordinates } from './geo';
import i18n from '@/i18n';

import type { LocationPurpose, LocationResult, PlaceInfo } from './location-types';

/**
 * Web preview: browsers inside the preview page can't use real GPS,
 * so we pretend. Saved spots go to a sample point, and check-ins land
 * inside or outside it depending on the "Preview location" setting.
 */
export const isSimulatedLocation = true;

const SAMPLE_SPOT: Coordinates = { latitude: 37.5665, longitude: 126.978 };

export type PreviewPosition = 'inside' | 'outside';

export const usePreviewLocation = create<{
  position: PreviewPosition;
  setPosition: (position: PreviewPosition) => void;
}>((set) => ({
  position: 'inside',
  setPosition: (position) => set({ position }),
}));

export async function getCurrentPosition(purpose: LocationPurpose): Promise<LocationResult> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const meters =
    purpose === 'register' ? 0 : usePreviewLocation.getState().position === 'inside' ? 40 : 420;
  return { ok: true, coords: offsetNorth(SAMPLE_SPOT, meters), accuracy: 12, mocked: false };
}

/** Web preview: browsers can't reverse-geocode here, so the sample spot gets a sample address. */
export async function describePlace(_coords: Coordinates): Promise<PlaceInfo | null> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return i18n.language === 'ko'
    ? { name: '서울시청', address: '서울특별시 중구 세종대로 110' }
    : { name: 'Seoul City Hall', address: '110 Sejong-daero, Jung-gu, Seoul' };
}
