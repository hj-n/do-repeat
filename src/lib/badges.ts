/**
 * 인증 뱃지: 지금까지 인증한 날 수(모든 반복을 합쳐 하루는 한 번)에 따라 단계가 올라가요.
 * 7일 · 30일 · 50일 · 100일 · 200일 · 365일 (달성 게시물의 단계와 같아요). 7일 전에는 없어요.
 */
export const BADGE_TIERS = [7, 30, 50, 100, 200, 365] as const;

export function badgeTier(days: number): number | null {
  for (let i = BADGE_TIERS.length - 1; i >= 0; i--) if (days >= BADGE_TIERS[i]) return BADGE_TIERS[i];
  return null;
}

/** 인증한 날 수: 광고로 이어간 날은 빼고, 같은 날 여러 반복은 하루로 */
export function checkInDays(checkIns: { day: string; bridged?: boolean }[]): number {
  return new Set(checkIns.filter((c) => !c.bridged).map((c) => c.day)).size;
}
