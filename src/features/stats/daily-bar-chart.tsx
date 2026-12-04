import { chart } from 'ggaction/basic';
import { renderToSVG } from 'ggaction/svg';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Star } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { SvgXml } from 'react-native-svg';

import type { ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const HEIGHT = 150;
/** ggaction이 축 이름표를 넣을 자리까지 계산한 최소 여백 (x 이름표 처음·끝, y 눈금 3개). 위는 "★ 최고 65분" 자리, 오른쪽은 "평균 / 51.7분" 자리 */
const MARGIN = { top: 24, right: 46, bottom: 30 } as const;
/**
 * 왼쪽 여백은 y 눈금 글자 길이에 따라 달라요 ("5"는 20px, "60"은 26px, "1000"은 38px).
 * 좁은 것부터 그려 보고, ggaction이 "이름표가 안 들어가요"라고 하면 넓혀요.
 */
const LEFT_MARGINS = [20, 26, 32, 38, 44, 50, 56, 62];
/** 10px 굵은 글자 너비 어림값 (한글 10, 나머지 6) */
function textWidth(text: string): number {
  return [...text].reduce((sum, ch) => sum + (/[가-힣]/.test(ch) ? 10 : 6), 0);
}
/** 오른쪽 "평균 / 40.6 min" 자리: 기본 46보다 길면 넓혀요 */
function rightMargin(text: string): number {
  return Math.max(MARGIN.right, Math.ceil(textWidth(text)) + 4);
}
const BAR_BAND = 0.5;
const NO_FILL: (number | undefined)[] = [];

type DailyBarChartProps = {
  /** x축 칸 이름 (날짜), 왼쪽이 오래된 날 */
  labels: string[];
  /** 칸마다 값. 답이 없는 날은 undefined (빈칸으로 남아요) */
  values: (number | undefined)[];
  /** 광고로 이어간 날의 어림값 (양옆 평균). 연한 회색 막대로, 평균·최고에는 안 넣어요 */
  filled?: (number | undefined)[];
  /** 평균 점선 자리 (없으면 막대 값들의 평균). 주·달 막대일 때 모든 답의 평균을 넘겨요 */
  average?: number;
  selected: number;
  onSelect: (index: number) => void;
  /** 칸을 화면 낭독기로 읽을 때: "11월 20일, 7 시간" */
  describe: (index: number) => string;
  /** 평균 점선 이름표 ("평균") */
  averageLabel: string;
  /** 가장 높은 막대 위 이름표 ("최고") */
  bestLabel: string;
  /** 값을 단위와 함께 ("51.7분") */
  formatValue: (value: number) => string;
};

/** 위로 넉넉한 깔끔한 최댓값 (1, 2, 2.5, 5, 10 단위): 가장 높은 막대 위에 별이 들어갈 자리 */
function niceMax(max: number): number {
  const target = Math.max(1, max * 1.12);
  const mag = 10 ** Math.floor(Math.log10(target));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * mag >= target) return step * mag;
  return 10 * mag;
}

/** ggaction으로 막대를 그려 SVG 글자로 돌려줘요. 이 여백으로 못 그리면 null */
function drawChart(
  width: number,
  left: number,
  right: number,
  labels: string[],
  values: (number | undefined)[],
  filled: (number | undefined)[],
  yMax: number,
  theme: ThemeColors,
): string | null {
  try {
    const program = chart()
      .createCanvas({ width, height: HEIGHT, background: 'transparent', margin: { ...MARGIN, left, right } })
      .applyTheme({
        theme: {
          base: 'light',
          tokens: { background: 'transparent', text: theme.textMuted, mutedText: theme.textMuted, axis: theme.grid, grid: theme.grid },
        },
      })
      .createData({
        values: labels.map((label, i) => ({
          day: label,
          value: values[i] ?? filled[i] ?? null,
          kind: values[i] === undefined && filled[i] !== undefined ? 'filled' : 'answer',
        })),
      })
      .createBarPlot({
        x: { field: 'day', fieldType: 'nominal', scale: { domain: labels } },
        // y축을 직접 정해서, 막대 꼭대기 위치를 알고 별·평균선을 얹어요
        y: { field: 'value', scale: { domain: [0, yMax] } },
        missing: 'skip',
        width: { band: BAR_BAND },
        // 답한 날은 대표 색, 광고로 이어간 날은 연한 회색
        color: {
          field: 'kind',
          fieldType: 'nominal',
          scale: { domain: ['answer', 'filled'], range: [theme.chart, theme.chartMuted] },
          layout: 'stack',
        },
        // 막대 끝만 4px 둥글게, 바닥은 반듯하게
        bar: { cornerRadiusTopLeft: 4, cornerRadiusTopRight: 4 },
        guides: {
          axes: {
            x: {
              title: false,
              line: { color: theme.grid, lineWidth: 1 },
              ticksAndLabels: {
                values: [labels[0], labels[labels.length - 1]],
                ticks: { length: 0 },
                labels: { color: theme.textMuted, fontSize: 10 },
              },
            },
            y: {
              title: false,
              line: false,
              ticksAndLabels: { count: 3, ticks: { length: 0 }, labels: { color: theme.textMuted, fontSize: 10 } },
            },
          },
          grid: { horizontal: { color: theme.grid, lineWidth: 1 }, vertical: false },
          legend: false,
        },
      });

    return renderToSVG(program);
  } catch {
    return null;
  }
}

/** 눈금 글자가 들어가는 가장 좁은 왼쪽 여백으로 그려요 */
function fitChart(
  width: number,
  right: number,
  labels: string[],
  values: (number | undefined)[],
  filled: (number | undefined)[],
  yMax: number,
  theme: ThemeColors,
) {
  for (const left of LEFT_MARGINS) {
    if (width <= left + right) break;
    const svg = drawChart(width, left, right, labels, values, filled, yMax, theme);
    if (svg) return { svg, left };
  }
  // 너무 좁은 화면 등 ggaction이 그릴 수 없을 때는 그래프만 빼요 (위의 숫자 요약과 기록은 그대로)
  return null;
}

/**
 * 날짜별 막대 그래프 (칸은 하루, 한 주, 한 달 모두 돼요). 그래프는 ggaction으로 그려 SVG로 받고, react-native-svg로 보여줘요.
 * 위에 가볍게 얹어요: 가장 높은 막대 위 "★ 최고 65분", 평균 점선과 오른쪽 "평균 51.7분" (응원 한마디는 그래프 바로 위 줄에, question-stats.tsx).
 * 고른 날은 막대 뒤에 옅은 기둥으로 표시하고, 칸마다 누를 수 있어요.
 */
export function DailyBarChart({
  labels,
  values,
  filled = NO_FILL,
  average: givenAverage,
  selected,
  onSelect,
  describe,
  averageLabel,
  bestLabel,
  formatValue,
}: DailyBarChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const logged = values.filter((v): v is number => v !== undefined);
  const max = logged.length ? Math.max(...logged) : 0;
  const yMax = niceMax(max);
  const average = givenAverage ?? (logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0);
  const averageText = formatValue(Math.round(average * 10) / 10);
  const right = logged.length >= 2 ? rightMargin(averageText) : MARGIN.right;
  const drawn = useMemo(
    () => fitChart(width, right, labels, values, filled, yMax, theme),
    [width, right, labels, values, filled, yMax, theme],
  );

  const left = drawn?.left ?? LEFT_MARGINS[0];
  const plotWidth = width - left - right;
  const slot = plotWidth / labels.length;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const yOf = (v: number) => MARGIN.top + plotHeight * (1 - v / yMax);
  const xOf = (i: number) => left + slot * (i + 0.5);

  const bestIndex = logged.length >= 2 ? values.lastIndexOf(max) : -1;
  // "★ 최고 65분"은 막대 위 가운데에 두되, 그래프 칸 안에서만 (오른쪽 "평균" 이름표, 왼쪽 눈금과 안 겹치게)
  const bestText = `${bestLabel} ${formatValue(max)}`;
  const bestBox = Math.ceil(textWidth(bestText)) + 16;
  const bestRaw = xOf(bestIndex) - bestBox / 2;
  const bestMaxLeft = Math.max(left, left + plotWidth - bestBox);
  const bestLeft = Math.min(Math.max(bestRaw, left), bestMaxLeft);
  const bestAlign = bestRaw > bestMaxLeft ? 'justify-end' : bestRaw < left ? 'justify-start' : 'justify-center';

  return (
    <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {width > 0 && selected >= 0 ? (
        <View
          className="bg-muted absolute rounded-md"
          style={{ left: left + slot * selected, width: slot, top: MARGIN.top, bottom: MARGIN.bottom }}
        />
      ) : null}
      {drawn ? (
        <View className="absolute inset-0">
          <SvgXml xml={drawn.svg} width={width} height={HEIGHT} />
        </View>
      ) : null}

      {drawn && width > 0 ? (
        <View pointerEvents="none" className="absolute inset-0">
          {/* 평균 점선, 이름표는 오른쪽 여백에 */}
          {logged.length >= 2 ? (
            <>
              <View className="border-primary/40 absolute border-t border-dashed" style={{ left, width: plotWidth, top: yOf(average) }} />
              <View className="absolute" style={{ left: left + plotWidth + 4, right: 0, top: yOf(average) - 12 }}>
                <Text className="text-primary/70 text-[10px] font-semibold leading-3" numberOfLines={1}>
                  {averageLabel}
                </Text>
                <Text className="text-primary text-[10px] font-semibold leading-3" numberOfLines={1}>
                  {averageText}
                </Text>
              </View>
            </>
          ) : null}
          {/* 가장 높은 막대 위 "★ 최고 65분" */}
          {bestIndex >= 0 ? (
            <View
              className={cn('absolute flex-row items-center gap-0.5', bestAlign)}
              style={{ left: bestLeft, width: Math.min(bestBox, plotWidth), top: yOf(max) - 18 }}>
              <Icon as={Star} fill={theme.badgeYear} color={theme.badgeYear} className="size-3" />
              <Text className="text-foreground text-[10px] font-semibold leading-3" numberOfLines={1}>
                {bestText}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View className="absolute flex-row" style={{ left, right, top: 0, bottom: MARGIN.bottom }}>
        {labels.map((label, i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={describe(i)}
            accessibilityState={{ selected: i === selected }}
            onPress={() => onSelect(i)}
            className="h-full flex-1"
          />
        ))}
      </View>
    </View>
  );
}
