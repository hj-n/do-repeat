import type { TFunction } from 'i18next';

import { localeTag } from '@/i18n';

import { fromDateKey, type DateKey } from './streak';

/** "Thursday, November 26" / "11월 26일 목요일" */
export function formatToday(language: string, date: Date = new Date()): string {
  return new Intl.DateTimeFormat(localeTag(language), {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

/** "T" / "목" */
export function weekdayInitial(key: DateKey, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { weekday: 'narrow' }).format(
    fromDateKey(key),
  );
}

export function dayOfMonth(key: DateKey): number {
  return fromDateKey(key).getDate();
}

/** "now", "5m", "3h", "2d" / "방금", "5분 전", "3시간 전", "2일 전"; older than a week → "Nov 12" */
export function timeAgo(iso: string, t: TFunction, language: string, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return t('time.justNow');
  if (minutes < 60) return t('time.minutes', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('time.hours', { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('time.days', { n: days });
  return new Intl.DateTimeFormat(localeTag(language), { month: 'short', day: 'numeric' }).format(new Date(iso));
}

/** "오전 7:12" / "7:12 AM" */
export function formatClock(iso: string, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

/** "11월 27일 (금)" / "Fri, Nov 27" */
export function formatShortDay(key: DateKey, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { weekday: 'short', month: 'short', day: 'numeric' }).format(
    fromDateKey(key),
  );
}

/**
 * 시각 문자열 → 밀리초. 인증 시각은 UTC("…Z")로도, 현지 시각("2026-12-04T15:30:00")으로도 저장돼서
 * 글자로 비교하면 순서가 틀려요. 항상 이걸로 비교해요.
 */
export function timeOf(at: string): number {
  return new Date(at).getTime();
}

/** 최근 것이 먼저 (정렬용) */
export const newestFirst = (a: { at: string }, b: { at: string }) => timeOf(b.at) - timeOf(a.at);

/** "3월" / "Mar" (통계 1년 막대 아래) */
export function formatMonthShort(key: DateKey, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { month: 'short' }).format(fromDateKey(key));
}

/** "2026년 3월" / "March 2026" */
export function formatMonth(key: DateKey, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { year: 'numeric', month: 'long' }).format(fromDateKey(key));
}

/** "11월 3일~9일" / "Nov 3 – 9" (통계 주 막대). formatRange가 없는 기기에서는 두 날짜를 이어 써요 */
export function formatDayRange(from: DateKey, to: DateKey, language: string): string {
  const format = new Intl.DateTimeFormat(localeTag(language), { month: 'short', day: 'numeric' });
  const [a, b] = [fromDateKey(from), fromDateKey(to)];
  return typeof format.formatRange === 'function' ? format.formatRange(a, b) : `${format.format(a)} – ${format.format(b)}`;
}

/** "12월 4일" / "Dec 4" */
export function formatMonthDay(key: DateKey, language: string): string {
  return new Intl.DateTimeFormat(localeTag(language), { month: 'short', day: 'numeric' }).format(fromDateKey(key));
}
