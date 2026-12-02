/**
 * 놓친 날 이어가기 (광고).
 * - 놓친 날이 1~7일이면 이을 수 있어요. 8일 이상이면 끊겨요
 * - 광고 길이는 놓친 날 수로 묶어요: 1일 15초, 2~3일 30초, 4~7일 30초 2개
 * - 이어간 날도 연속에 들어가요 (계속 신경 쓰고 있다는 뜻이라서). 총 횟수에는 안 들어가요
 * - 오늘 인증하면서 물어봐요 (광고만 보고 다시 안 하는 걸 막으려고)
 */
import { addDays, summarizeStreak, toDateKey, type DateKey } from './streak';

export const BRIDGE_MAX_DAYS = 7;

/** 놓친 날 수 → 광고 길이(초) 목록 */
export function bridgeAds(missed: number): number[] {
  if (missed <= 0) return [];
  if (missed === 1) return [15];
  if (missed <= 3) return [30];
  return [30, 30];
}

export type BridgeGap = {
  /** 이어갈 날들 (오래된 날부터) */
  missed: DateKey[];
  /** 끊기기 전 연속 */
  streakBefore: number;
};

/**
 * 오늘 전에 놓친 날들. 이을 수 있으면(1~7일) 그 날들과 끊기기 전 연속을, 아니면 null.
 * 오늘 했는지는 상관없어요 (오늘 인증한 뒤에도 물어보니까).
 */
export function bridgeableGap(days: Iterable<DateKey>, today: DateKey = toDateKey()): BridgeGap | null {
  const before = [...new Set(days)].filter((d) => d < today).sort();
  const last = before[before.length - 1];
  if (!last) return null;
  const missed: DateKey[] = [];
  for (let d = addDays(last, 1); d < today; d = addDays(d, 1)) missed.push(d);
  if (missed.length === 0 || missed.length > BRIDGE_MAX_DAYS) return null;
  return { missed, streakBefore: summarizeStreak(before, last).current };
}
