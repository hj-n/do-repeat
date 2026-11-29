/**
 * Straight-line trend (least squares) through the days that have a value.
 * Returns null with fewer than 2 values.
 */
export function linearTrend(values: (number | undefined)[]): {
  /** first and last day index that have a value */
  first: number;
  last: number;
  /** value of the trend line at a day index */
  at: (index: number) => number;
  /** change per day */
  slope: number;
} | null {
  const points = values.flatMap((v, i) => (v === undefined ? [] : [[i, v] as const]));
  if (points.length < 2) return null;
  const n = points.length;
  const sx = points.reduce((a, [x]) => a + x, 0);
  const sy = points.reduce((a, [, y]) => a + y, 0);
  const sxx = points.reduce((a, [x]) => a + x * x, 0);
  const sxy = points.reduce((a, [x, y]) => a + x * y, 0);
  const denominator = n * sxx - sx * sx;
  const slope = denominator === 0 ? 0 : (n * sxy - sx * sy) / denominator;
  const intercept = (sy - slope * sx) / n;
  return { first: points[0][0], last: points[n - 1][0], at: (i) => intercept + slope * i, slope };
}

/** up / down / flat: flat when the line moves less than 5% of the average over the period */
export function trendDirection(values: (number | undefined)[]): 'up' | 'down' | 'flat' | null {
  const trend = linearTrend(values);
  if (!trend) return null;
  const logged = values.filter((v): v is number => v !== undefined);
  const average = logged.reduce((a, b) => a + b, 0) / logged.length;
  const change = trend.at(trend.last) - trend.at(trend.first);
  if (Math.abs(change) < Math.abs(average) * 0.05) return 'flat';
  return change > 0 ? 'up' : 'down';
}
