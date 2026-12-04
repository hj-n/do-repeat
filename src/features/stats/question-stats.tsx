import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SectionHeader } from '@/components/section-header';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { localeTag } from '@/i18n';
import { cheerIndex, cheerKind, yesCheerKind } from '@/lib/cheer';
import { formatDayRange, formatMonth, formatMonthShort, formatShortDay } from '@/lib/dates';
import { Sparkles } from '@/lib/icons';
import { withUnit } from '@/lib/questions';
import { mean, STATS_PERIODS, statsBuckets, statsUnit, type StatsBucket, type StatsPeriod } from '@/lib/stats-period';
import type { DateKey } from '@/lib/streak';
import { useAppStore, type AnswerValue, type Habit, type Question } from '@/store/app-store';

import { DailyBarChart } from './daily-bar-chart';

/**
 * 기록 항목의 통계. 제목 줄 오른쪽에서 기간을 골라요: 14일 · 31일 · 3개월 · 6개월 · 1년 (`stats-period.ts`).
 * 질문마다 세 줄로 간단하게, 글자 크기는 모두 같게:
 * 1. 질문 (굵게)
 * 2. 막대를 누른 날의 값(왼쪽, "12월 4일 (금) · 4잔", 주·달 막대는 "11월 3일~9일 · 평균 4잔") + 오른쪽 응원 한마디(✨)
 *    예/아니오 질문은 "13일 중 10일"
 * 3. 숫자 질문은 막대 그래프(ggaction, daily-bar-chart.tsx: 위에 평균·최고), 예/아니오 질문은 비율 막대
 */
export function QuestionStats({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const checkIns = useAppStore((s) => s.checkIns);
  const [period, setPeriod] = useState<StatsPeriod>('14d');
  const questions = habit.questions ?? [];
  const buckets = statsBuckets(period);
  const days = buckets.flatMap((b) => b.days);
  const byDay = new Map(checkIns.filter((c) => c.habitId === habit.id).map((c) => [c.day, c.answers]));
  const answerOn = (q: Question, day: DateKey) => byDay.get(day)?.[q.id];
  const anyAnswer = questions.some((q) => days.some((d) => answerOn(q, d) !== undefined));

  if (questions.length === 0) return null;

  return (
    <View className="gap-2">
      <SectionHeader title={t('stats.title')} action={<PeriodPicker value={period} onChange={setPeriod} />} />
      {anyAnswer ? (
        <View className="gap-8">
          {questions.map((q) =>
            q.type === 'number' ? (
              // 기간을 바꾸면 고른 막대는 풀어요
              <NumberStat
                key={`${q.id}-${period}`}
                question={q}
                period={period}
                buckets={buckets}
                valueOn={(day) => {
                  const v = answerOn(q, day);
                  return typeof v === 'number' ? v : undefined;
                }}
              />
            ) : (
              <YesNoStat key={q.id} question={q} values={days.map((d) => answerOn(q, d))} />
            ),
          )}
        </View>
      ) : (
        <Text className="text-muted-foreground text-sm">{t('stats.empty')}</Text>
      )}
    </View>
  );
}

/** 기간 고르기 (shadcn ToggleGroup, 색 없이) */
function PeriodPicker({ value, onChange }: { value: StatsPeriod; onChange: (period: StatsPeriod) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      accessibilityLabel={t('stats.periodLabel')}
      value={value}
      onValueChange={(next) => {
        const found = STATS_PERIODS.find((p) => p === next);
        if (found) onChange(found);
      }}>
      {STATS_PERIODS.map((p, i) => (
        <ToggleGroupItem
          key={p}
          value={p}
          aria-label={t(`stats.periodName.${p}`)}
          isFirst={i === 0}
          isLast={i === STATS_PERIODS.length - 1}
          className="px-2">
          <Text className="text-xs">{t(`stats.period.${p}`)}</Text>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function NumberStat({
  question,
  period,
  buckets,
  valueOn,
}: {
  question: Question;
  period: StatsPeriod;
  buckets: StatsBucket[];
  valueOn: (day: DateKey) => number | undefined;
}) {
  const { t, i18n } = useTranslation();
  const unit = statsUnit(period);
  // 막대 값: 하루면 그날 답, 주·달이면 그 안의 답 평균
  const values = buckets.map((b) => mean(b.days.map(valueOn)));
  // 평균선은 기간 안 모든 답의 평균
  const average = mean(buckets.flatMap((b) => b.days.map(valueOn)));
  // 처음엔 아무 막대도 안 골라요. 막대를 누르면 그 값, 같은 막대를 다시 누르면 풀려요
  const [selected, setSelected] = useState(-1);

  // "평균 51.7분": 한글 단위는 숫자에 붙여요
  const format = (n: number) =>
    withUnit(new Intl.NumberFormat(localeTag(i18n.language), { maximumFractionDigits: 1 }).format(n), question.unit);
  const first = (i: number) => buckets[i].days[0];
  const label = (i: number) =>
    unit === 'month' ? formatMonthShort(first(i), i18n.language) : `${Number(first(i).slice(5, 7))}/${Number(first(i).slice(8, 10))}`;
  const when = (i: number) => {
    const days = buckets[i].days;
    if (unit === 'day') return formatShortDay(days[0], i18n.language);
    if (unit === 'week') return formatDayRange(days[0], days[days.length - 1], i18n.language);
    return formatMonth(days[0], i18n.language);
  };
  const valueText = (i: number) => {
    const v = values[i];
    if (v === undefined) return t('stats.noAnswer');
    return unit === 'day' ? format(v) : `${t('cheer.average')} ${format(Math.round(v * 10) / 10)}`;
  };
  // 상승/하락 대신 응원 한마디 (종류마다 15개, 날마다 바뀌어요)
  const kind = cheerKind(values);
  const cheer = kind ? t(`cheer.${kind}${cheerIndex(question.id)}` as 'cheer.up1') : null;

  return (
    <View className="gap-2">
      <Text className="font-semibold">{question.text}</Text>
      {average === undefined ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          {/* 평균·최고 값은 그래프 위에. 이 줄은 누른 막대의 값(왼쪽)과 응원 한마디(오른쪽) */}
          <SummaryRow cheer={cheer}>
            {selected >= 0 ? (
              <>
                {when(selected)} · <Value>{valueText(selected)}</Value>
              </>
            ) : null}
          </SummaryRow>
          <DailyBarChart
            labels={buckets.map((_, i) => label(i))}
            values={values}
            average={average}
            selected={selected}
            onSelect={(i) => setSelected((current) => (current === i ? -1 : i))}
            averageLabel={t('cheer.average')}
            bestLabel={t('cheer.best')}
            formatValue={(n) => format(Math.round(n * 10) / 10)}
            describe={(i) => `${when(i)}, ${valueText(i)}`}
          />
        </>
      )}
    </View>
  );
}

function YesNoStat({ question, values }: { question: Question; values: (AnswerValue | undefined)[] }) {
  const { t } = useTranslation();
  const answered = values.filter((v) => typeof v === 'boolean');
  const yes = answered.filter(Boolean).length;
  const share = answered.length ? (yes / answered.length) * 100 : 0;
  const cheer = answered.length ? t(`cheer.${yesCheerKind(share / 100)}${cheerIndex(question.id)}` as 'cheer.yesHigh1') : null;

  return (
    <View className="gap-2">
      <Text className="font-semibold">{question.text}</Text>
      {answered.length === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          <SummaryRow cheer={cheer}>
            <Value>{t('stats.yesOf', { yes, total: answered.length })}</Value>
          </SummaryRow>
          <Progress
            value={share}
            accessibilityLabel={`${question.text}: ${t('stats.yesOf', { yes, total: answered.length })}`}
            className="bg-chart-track h-2"
            indicatorClassName="bg-chart"
          />
        </>
      )}
    </View>
  );
}

/** 요약 한 줄 (작은 회색 글자, 값만 검정) + 오른쪽 응원 한마디. 좁으면 응원은 아래 줄로 */
function SummaryRow({ cheer, children }: { cheer: string | null; children?: ReactNode }) {
  if (!children && !cheer) return null;
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
      {children ? <Text className="text-muted-foreground text-sm">{children}</Text> : <View />}
      {cheer ? (
        <View className="flex-row items-center gap-1">
          <Icon as={Sparkles} className="text-primary size-3" />
          <Text className="text-primary text-xs font-medium">{cheer}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** 요약 안의 값: 같은 크기, 검정 */
function Value({ children }: { children: ReactNode }) {
  return <Text className="text-foreground text-sm font-medium">{children}</Text>;
}
