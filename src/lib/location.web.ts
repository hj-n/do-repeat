import { create } from 'zustand';

import { isPreviewBuild } from './build';
import { offsetNorth, type Coordinates } from './geo';
import i18n from '@/i18n';

import type { LocationPurpose, LocationResult, PlaceInfo } from './location-types';

/**
 * 웹 위치
 * - claude.ai 미리보기 페이지(EXPO_PUBLIC_PREVIEW=1로 빌드): 브라우저가 GPS를 막아서 흉내 내요.
 *   등록한 장소는 예시 지점(서울시청)이고, 인증은 설정 > 개발용 > 미리보기 위치(안/밖)에 따라 돼요.
 * - 실제 웹 주소(GitHub Pages): 브라우저 GPS를 써요 (https 주소에서만 위치 권한을 물어봐요. http면 브라우저가 바로 막아요).
 *   주소 찾기(역지오코딩)는 브라우저에 없어서 장소 이름은 "내 장소"로 저장돼요.
 */
export const isWebPreview = isPreviewBuild;
export const isSimulatedLocation = isWebPreview;

const SAMPLE_SPOT: Coordinates = { latitude: 37.5665, longitude: 126.978 };
const TIMEOUT_MS = 15_000;
const MAX_AGE_MS = 2 * 60_000;

export type PreviewPosition = 'inside' | 'outside';

export const usePreviewLocation = create<{
  position: PreviewPosition;
  setPosition: (position: PreviewPosition) => void;
}>((set) => ({
  position: 'inside',
  setPosition: (position) => set({ position }),
}));

export async function getCurrentPosition(purpose: LocationPurpose): Promise<LocationResult> {
  if (!isWebPreview) return browserPosition();
  await new Promise((resolve) => setTimeout(resolve, 900));
  const meters =
    purpose === 'register' ? 0 : usePreviewLocation.getState().position === 'inside' ? 40 : 420;
  return { ok: true, coords: offsetNorth(SAMPLE_SPOT, meters), accuracy: 12, mocked: false };
}

/** 브라우저 GPS (휴대폰 브라우저는 GPS, 컴퓨터는 와이파이·IP로 대략) */
function browserPosition(): Promise<LocationResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({ ok: false, reason: 'unavailable' });
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          ok: true,
          coords: { latitude: p.coords.latitude, longitude: p.coords.longitude },
          accuracy: Number.isFinite(p.coords.accuracy) ? p.coords.accuracy : null,
          mocked: false,
        }),
      (error) => resolve({ ok: false, reason: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: TIMEOUT_MS, maximumAge: MAX_AGE_MS },
    );
  });
}

/** 미리보기는 예시 주소, 실제 웹은 주소를 못 찾아요 (null이면 "내 장소") */
export async function describePlace(_coords: Coordinates): Promise<PlaceInfo | null> {
  if (!isWebPreview) return null;
  await new Promise((resolve) => setTimeout(resolve, 300));
  return i18n.language === 'ko'
    ? { name: '서울시청', address: '서울특별시 중구 세종대로 110' }
    : { name: 'Seoul City Hall', address: '110 Sejong-daero, Jung-gu, Seoul' };
}
