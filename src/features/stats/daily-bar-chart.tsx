import { chart } from 'ggaction/basic';
import { renderToSVG } from 'ggaction/svg';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Sparkles, Star } from '@/lib/icons';
import { SvgXml } from 'react-native-svg';

import type { ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { linearTrend } from '@/lib/stats';

const HEIGHT = 178;
/** ggaction이 축 이름표를 넣을 자리까지 계산한 최소 여백 (x 이름표 처음·끝, y 눈금 3개). 위는 응원 말풍선 자리 */
const MARGIN = { top: 50, right: 34, bottom: 30 } as const;
/** 말풍선 줄 (그래프 위 띠) */
const BUBBLE_TOP = 10;
const BUBBLE_HEIGHT = 22;
/**
 * 왼쪽 여백은 y 눈금 글자 길이에 따라 달라요 ("5"는 20px, "60"은 26px, "1000"은 38px).
 * 좁은 것부터 그려 보고, ggaction이 "이름표가 안 들어가요"라고 하면 넓혀요.
 */
const LEFT_MARGINS = [20, 26, 32, 38, 44, 50, 56, 62];
const BAR_BAND = 0.5;

type DailyBarChartProps = {
  /** x축 칸 이름 (날짜), 왼쪽이 오래된 날 */
  labels: string[];
  /** 칸마다 값. 답이 없는 날은 undefined (빈칸으로 남아요) */
  values: (number | undefined)[];
  selected: number;
  onSelect: (index: number) => void;
  /** 칸을 화면 낭독기로 읽을 때: "11월 20일, 7 시간" */
  describe: (index: number) => string;
  /** 가장 최근 막대 위 말풍선 응원 문구 ("쑥쑥 오르는 중!") */
  cheer?: string | null;
  /** 평균 점선 이름표 ("평균") */
  averageLabel: string;
};

/** 위로 넉넉한 깔끔한 최댓값 (1, 2, 2.5, 5, 10 단위): 막대 위에 별과 말풍선이 들어갈 자리 */
function niceMax(max: number): number {
  const target = Math.max(1, max * 1.12);
  const mag = 10 ** Math.floor(Math.log10(target));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * mag >= target) return step * mag;
  return 10 * mag;
}

/** ggaction으로 막대 + 추세선을 그려 SVG 글자로 돌려줘요. 이 여백으로 못 그리면 null */
function drawChart(
  width: number,
  left: number,
  labels: string[],
  values: (number | undefined)[],
  yMax: number,
  theme: ThemeColors,
): string | null {
  try {
    let program = chart()
      .createCanvas({ width, height: HEIGHT, background: 'transparent', margin: { ...MARGIN, left } })
      .applyTheme({
        theme: {
          base: 'light',
          tokens: { background: 'transparent', text: theme.textMuted, mutedText: theme.textMuted, axis: theme.grid, grid: theme.grid },
        },
      })
      .createData({ values: labels.map((label, i) => ({ day: label, value: values[i] ?? null })) })
      .createBarPlot({
        x: { field: 'day', fieldType: 'nominal', scale: { domain: labels } },
        // y축을 직접 정해서, 막대 꼭대기 위치를 알고 별·말풍선·평균선을 얹어요
        y: { field: 'value', scale: { domain: [0, yMax] } },
        missing: 'skip',
        width: { band: BAR_BAND },
        // 막대 끝만 4px 둥글게, 바닥은 반듯하게
        bar: { fill: theme.chart, cornerRadiusTopLeft: 4, cornerRadiusTopRight: 4 },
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
        },
      });

    // 추세선: 기록이 있는 첫날부터 마지막 날까지, 막대와 같은 x·y 축척 위에 점선으로
    const trend = linearTrend(values);
    if (trend) {
      program = program
        .createData({
          id: 'trend',
          values: labels.slice(trend.first, trend.last + 1).map((day, i) => ({ day, trend: trend.at(trend.first + i) })),
        })
        .createLineMark({ id: 'trendline', data: 'trend', stroke: theme.textMuted, strokeWidth: 2, lineCap: 'round' })
        .encodeX({ target: 'trendline', field: 'day', fieldType: 'nominal', scale: { id: 'x' } })
        .encodeY({ target: 'trendline', field: 'trend', scale: { id: 'y' } })
        .encodeStrokeDash({ target: 'trendline', value: [0.1, 5] });
    }
    return renderToSVG(program);
  } catch {
    return null;
  }
}

/** 눈금 글자가 들어가는 가장 좁은 왼쪽 여백으로 그려요 */
function fitChart(width: number, labels: string[], values: (number | undefined)[], yMax: number, theme: ThemeColors) {
  for (const left of LEFT_MARGINS) {
    if (width <= left + MARGIN.right) break;
    const svg = drawChart(width, left, labels, values, yMax, theme);
    if (svg) return { svg, left };
  }
  // 너무 좁은 화면 등 ggaction이 그릴 수 없을 때는 그래프만 빼요 (위의 숫자 요약과 기록은 그대로)
  return null;
}

/**
 * 날짜별 막대 그래프 + 점선 추세선. 그래프는 ggaction으로 그려 SVG로 받고, react-native-svg로 보여줘요.
 * 위에 꾸밈을 얹어요: 가장 최근 막대 위 응원 말풍선, 가장 높은 막대 위 금색 별, 평균 점선.
 * 고른 날은 막대 뒤에 옅은 기둥으로 표시하고, 칸마다 누를 수 있어요.
 */
export function DailyBarChart({ labels, values, selected, onSelect, describe, cheer, averageLabel }: DailyBarChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [bubbleWidth, setBubbleWidth] = useState(0);

  const logged = values.filter((v): v is number => v !== undefined);
  const max = logged.length ? Math.max(...logged) : 0;
  const yMax = niceMax(max);
  const drawn = useMemo(() => fitChart(width, labels, values, yMax, theme), [width, labels, values, yMax, theme]);

  const left = drawn?.left ?? LEFT_MARGINS[0];
  const plotWidth = width - left - MARGIN.right;
  const slot = plotWidth / labels.length;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const yOf = (v: number) => MARGIN.top + plotHeight * (1 - v / yMax);
  const xOf = (i: number) => left + slot * (i + 0.5);

  const average = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
  const bestIndex = logged.length >= 2 ? values.lastIndexOf(max) : -1;
  const lastIndex = values.map((v, i) => (v === undefined ? -1 : i)).reduce((a, b) => Math.max(a, b), -1);
  // 말풍선: 그래프 위 띠에 두고(막대를 가리지 않게), 가장 최근 막대까지 점선으로 이어요
  const bubbleLeft = lastIndex >= 0 ? Math.min(Math.max(xOf(lastIndex) - bubbleWidth / 2, 0), Math.max(0, width - bubbleWidth)) : 0;
  const lineTop = BUBBLE_TOP + BUBBLE_HEIGHT + 2;
  const lineBottom = lastIndex >= 0 ? yOf(values[lastIndex]!) - (lastIndex === bestIndex ? 20 : 4) : lineTop;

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
              <Text className="text-primary/70 absolute text-[10px] font-semibold leading-3" style={{ left: left + plotWidth + 4, top: yOf(average) - 6 }}>
                {averageLabel}
              </Text>
            </>
          ) : null}
          {/* 가장 높은 막대 위 금색 별 */}
          {bestIndex >= 0 ? (
            <View className="absolute" style={{ left: xOf(bestIndex) - 7, top: yOf(max) - 17 }}>
              <Icon as={Star} fill={theme.badgeYear} color={theme.badgeYear} className="size-3.5" />
            </View>
          ) : null}
          {/* 말풍선에서 가장 최근 막대까지 점선 */}
          {cheer && lastIndex >= 0 && lineBottom - lineTop > 4 ? (
            <View
              className="border-primary/40 absolute border-l border-dashed"
              style={{ left: xOf(lastIndex), top: lineTop, height: lineBottom - lineTop }}
            />
          ) : null}
          {/* 응원 말풍선 */}
          {cheer && lastIndex >= 0 ? (
            <View
              className="absolute items-center"
              style={{ left: bubbleLeft, top: BUBBLE_TOP, height: BUBBLE_HEIGHT, opacity: bubbleWidth ? 1 : 0 }}
              onLayout={(e) => setBubbleWidth(Math.round(e.nativeEvent.layout.width))}>
              <View className="bg-primary h-full flex-row items-center gap-1 rounded-full px-2.5">
                <Icon as={Sparkles} className="text-primary-foreground size-3" />
                <Text className="text-primary-foreground text-[11px] font-medium leading-4" numberOfLines={1}>
                  {cheer}
                </Text>
              </View>
              {/* 꼬리: 말풍선 아래에서 막대를 가리켜요 */}
              <View
                className="bg-primary absolute size-2 rounded-[2px]"
                style={{
                  bottom: -3,
                  left: Math.min(Math.max(xOf(lastIndex) - bubbleLeft - 4, 10), Math.max(10, bubbleWidth - 18)),
                  transform: [{ rotate: '45deg' }],
                }}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      <View className="absolute flex-row" style={{ left, right: MARGIN.right, top: 0, bottom: MARGIN.bottom }}>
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
