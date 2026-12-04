/**
 * 인증 뱃지: 지금까지 인증한 날 수(모든 반복을 합쳐 하루는 한 번)가
 * 1개월(30일) · 6개월(180일) · 1년(365일)을 넘으면 붙어요. 그 전에는 없어요.
 * 단계마다 색이 달라요: 1개월 회색, 6개월 대표 색, 1년 금색 (조금 더 커요).
 */
export type BadgeTier = 'month' | 'halfYear' | 'year';

export const BADGE_TIERS: { tier: BadgeTier; days: number }[] = [
  { tier: 'year', days: 365 },
  { tier: 'halfYear', days: 180 },
  { tier: 'month', days: 30 },
];

export function badgeTier(days: number): BadgeTier | null {
  return BADGE_TIERS.find((b) => days >= b.days)?.tier ?? null;
}

/** 인증한 날 수: 광고로 이어간 날은 빼고, 같은 날 여러 반복은 하루로 */
export function checkInDays(checkIns: { day: string; bridged?: boolean }[]): number {
  return new Set(checkIns.filter((c) => !c.bridged).map((c) => c.day)).size;
}
