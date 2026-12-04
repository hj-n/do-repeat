/**
 * 통계 기간: 최근 14일 / 1개월(30일) / 3개월 / 6개월 / 1년.
 * 막대 하나가 묶는 날:
 * - 14일, 1개월: 하루 (그날 답)
 * - 3개월(13주), 6개월(26주): 7일 (그 주 답의 평균). 오늘이 끝인 7일씩 거꾸로 묶어요
 * - 1년: 달 (그 달 답의 평균). 이번 달과 그 전 11달
 */
import { addDays, lastDays, toDateKey, type DateKey } from './streak';

export const STATS_PERIODS = ['14d', '1m', '3m', '6m', '1y'] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];

export type StatsUnit = 'day' | 'week' | 'month';

export type StatsBucket = {
  /** 막대 하나가 묶는 날 (오래된 날부터) */
  days: DateKey[];
};

export function statsUnit(period: StatsPeriod): StatsUnit {
  return period === '14d' || period === '1m' ? 'day' : period === '1y' ? 'month' : 'week';
}

/** 기간의 막대들 (왼쪽이 오래된 쪽) */
export function statsBuckets(period: StatsPeriod, today: DateKey = toDateKey()): StatsBucket[] {
  switch (period) {
    case '14d':
      return lastDays(14, today).map((d) => ({ days: [d] }));
    case '1m':
      return lastDays(30, today).map((d) => ({ days: [d] }));
    case '3m':
      return weeks(13, today);
    case '6m':
      return weeks(26, today);
    case '1y':
      return months(12, today);
  }
}

/**
 * 고를 수 있는 기간: 14일은 늘, 그보다 긴 기간은 바로 짧은 기간보다 오래된 기록이 있을 때만
 * (예: 20일 전 기록이 있으면 1개월까지, 40일 전이면 3개월까지). earliest = 가장 오래된 답한 날
 */
export function availablePeriods(earliest: DateKey | undefined, today: DateKey = toDateKey()): StatsPeriod[] {
  return STATS_PERIODS.filter((period, i) => {
    if (i === 0) return true;
    if (!earliest) return false;
    const shorterStart = statsBuckets(STATS_PERIODS[i - 1], today)[0].days[0];
    return earliest < shorterStart;
  });
}

function weeks(count: number, today: DateKey): StatsBucket[] {
  const days = lastDays(count * 7, today);
  return Array.from({ length: count }, (_, i) => ({ days: days.slice(i * 7, i * 7 + 7) }));
}

function months(count: number, today: DateKey): StatsBucket[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return Array.from({ length: count }, (_, i) => {
    // i = 0이 가장 오래된 달
    const index = year * 12 + (month - 1) - (count - 1 - i);
    const prefix = `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
    const days: DateKey[] = [];
    for (let d = `${prefix}-01`; d.startsWith(prefix) && d <= today; d = addDays(d, 1)) days.push(d);
    return { days };
  });
}

/** 숫자들의 평균 (없으면 undefined) */
export function mean(values: (number | undefined)[]): number | undefined {
  const logged = values.filter((v): v is number => v !== undefined);
  return logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : undefined;
}
