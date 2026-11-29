import { chart } from 'ggaction/basic';
import { renderToSVG } from 'ggaction/svg';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import type { ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { linearTrend } from '@/lib/stats';

const HEIGHT = 130;
/** ggaction이 축 이름표를 넣을 자리까지 계산한 최소 여백 (x 이름표 처음·끝, y 눈금 3개) */
const MARGIN = { top: 8, right: 16, bottom: 30 } as const;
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
};

/** ggaction으로 막대 + 추세선을 그려 SVG 글자로 돌려줘요. 이 여백으로 못 그리면 null */
function drawChart(
  width: number,
  left: number,
  labels: string[],
  values: (number | undefined)[],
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
        y: 'value',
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
function fitChart(width: number, labels: string[], values: (number | undefined)[], theme: ThemeColors) {
  for (const left of LEFT_MARGINS) {
    if (width <= left + MARGIN.right) break;
    const svg = drawChart(width, left, labels, values, theme);
    if (svg) return { svg, left };
  }
  // 너무 좁은 화면 등 ggaction이 그릴 수 없을 때는 그래프만 빼요 (위의 숫자 요약과 기록은 그대로)
  return null;
}

/**
 * 날짜별 막대 그래프 + 점선 추세선. 그래프는 ggaction으로 그려 SVG로 받고, react-native-svg로 보여줘요.
 * 고른 날은 막대 뒤에 옅은 기둥으로 표시하고, 칸마다 누를 수 있어요.
 */
export function DailyBarChart({ labels, values, selected, onSelect, describe }: DailyBarChartProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const drawn = useMemo(() => fitChart(width, labels, values, theme), [width, labels, values, theme]);

  const left = drawn?.left ?? LEFT_MARGINS[0];
  const plotWidth = width - left - MARGIN.right;
  const slot = plotWidth / labels.length;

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
