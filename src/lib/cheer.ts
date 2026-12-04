import { trendDirection } from './stats';
import { toDateKey } from './streak';

/**
 * 그래프 위 응원 문구의 종류.
 * - best: 가장 최근 기록이 지금까지 최고 (기록이 3번 이상일 때)
 * - up / down / flat: 추세선이 오르는지, 내리는지, 비슷한지
 */
export type CheerKind = 'best' | 'up' | 'down' | 'flat';

/** 종류마다 문구 수 (i18n의 cheer.up1 … cheer.up15) */
export const CHEER_COUNT = 15;

export function cheerKind(values: (number | undefined)[]): CheerKind | null {
  const logged = values.filter((v): v is number => v !== undefined);
  const lastIndex = values.map((v, i) => (v === undefined ? -1 : i)).reduce((a, b) => Math.max(a, b), -1);
  if (logged.length >= 3 && lastIndex >= 0 && values[lastIndex] === Math.max(...logged)) return 'best';
  return trendDirection(values);
}

/** 예/아니오 질문: 얼마나 자주 "예"였는지로 */
export type YesCheerKind = 'yesHigh' | 'yesMid' | 'yesLow';
export function yesCheerKind(share: number): YesCheerKind {
  return share >= 0.8 ? 'yesHigh' : share >= 0.5 ? 'yesMid' : 'yesLow';
}

/** 날마다 바뀌지만 하루 동안은 같은 문구 (질문마다 다르게): 1 … CHEER_COUNT */
export function cheerIndex(seed: string, day = toDateKey()): number {
  let h = 0;
  for (const ch of `${seed}:${day}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % CHEER_COUNT) + 1;
}
