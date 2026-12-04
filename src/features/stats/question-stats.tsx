import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SectionHeader } from '@/components/section-header';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { localeTag } from '@/i18n';
import { cheerIndex, cheerKind, yesCheerKind } from '@/lib/cheer';
import { formatDayRange, formatMonth, formatMonthDay, formatMonthShort, formatShortDay } from '@/lib/dates';
import { Sparkles } from '@/lib/icons';
import { withUnit } from '@/lib/questions';
import { availablePeriods, mean, statsBuckets, statsUnit, type StatsBucket, type StatsPeriod } from '@/lib/stats-period';
import { toDateKey, type DateKey } from '@/lib/streak';
import { useAppStore, type AnswerValue, type Habit, type Question } from '@/store/app-store';

import { DailyBarChart } from './daily-bar-chart';

/**
 * 기록 항목의 통계. 제목 줄 오른쪽 [14일 ⇅]을 누르면 기간 목록이 아래로 열려요: 14일 · 1개월 · 3개월 · 6개월 · 1년
 * (shadcn Select, `stats-period.ts`). 14일은 늘 있고, 긴 기간은 그만큼 오래된 기록이 있을 때만 목록에 나와요.
 * 질문마다 간단하게, 줄 수는 늘 같게 (막대를 눌러도 줄이 생기거나 없어지지 않아요):
 * 1. 질문 (굵게) | 오른쪽에 값: 막대를 누르면 "12월 4일 · 4잔"(주·달 막대는 "11/3~11/9 · 평균 4잔"), 예/아니오는 "13일 중 10일"
 * 2. 오른쪽에 응원 한마디(✨)
 * 3. 숫자 질문은 막대 그래프(ggaction, daily-bar-chart.tsx: 위에 평균·최고), 예/아니오 질문은 비율 막대
 */
export function QuestionStats({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const checkIns = useAppStore((s) => s.checkIns);
  const [picked, setPicked] = useState<StatsPeriod>('14d');
  const questions = habit.questions ?? [];
  const mine = checkIns.filter((c) => c.habitId === habit.id);
  const byDay = new Map(mine.map((c) => [c.day, c.answers]));
  // 광고로 이어간 날(쉬는 날): 그래프에 양옆 평균으로 연한 회색 막대
  const bridged = new Set(mine.filter((c) => c.bridged).map((c) => c.day));
  // 인증한 날, 시작한 날: 빈 막대를 누르면 "답 없음"(인증은 함) / "놓침"(연속이 끊김) / "시작 전"을 나눠 보여줘요
  const done = new Set(mine.filter((c) => !c.bridged).map((c) => c.day));
  const start = toDateKey(new Date(habit.createdAt));
  const answerOn = (q: Question, day: DateKey) => byDay.get(day)?.[q.id];
  // 가장 오래된 답한 날로 고를 수 있는 기간을 정해요 (고른 기간이 없어지면 14일로)
  const earliest = mine
    .filter((c) => questions.some((q) => c.answers?.[q.id] !== undefined))
    .reduce<DateKey | undefined>((min, c) => (min === undefined || c.day < min ? c.day : min), undefined);
  const periods = availablePeriods(earliest);
  const period = periods.includes(picked) ? picked : '14d';
  const buckets = statsBuckets(period);
  const days = buckets.flatMap((b) => b.days);
  const anyAnswer = questions.some((q) => days.some((d) => answerOn(q, d) !== undefined));

  if (questions.length === 0) return null;

  return (
    <View className="gap-2">
      <SectionHeader title={t('stats.title')} action={<PeriodPicker periods={periods} value={period} onChange={setPicked} />} />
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
                bridged={bridged}
                done={done}
                start={start}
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

/**
 * 기간 고르기: "14일 ⇅"(칸 없이 글자)을 누르면 목록이 열려요 (shadcn Select, 색 없이 체크로).
 * 고를 게 14일뿐이면 글자만 보여요.
 */
function PeriodPicker({
  periods,
  value,
  onChange,
}: {
  periods: StatsPeriod[];
  value: StatsPeriod;
  onChange: (period: StatsPeriod) => void;
}) {
  const { t } = useTranslation();
  const label = (p: StatsPeriod) => t(`stats.period.${p}`);
  if (periods.length < 2) return <Text className="text-muted-foreground text-sm">{label(value)}</Text>;
  return (
    <Select
      value={{ value, label: label(value) }}
      onValueChange={(option) => {
        const found = periods.find((p) => p === option?.value);
        if (found) onChange(found);
      }}>
      {/* 칸 없이 글자 + ⇅ (답 형식 고르기와 같은 모양) */}
      <SelectTrigger
        size="sm"
        aria-label={`${t('stats.periodLabel')}: ${label(value)}`}
        className="h-auto gap-1 border-0 bg-transparent px-0 py-0 shadow-none sm:h-auto dark:bg-transparent web:hover:bg-transparent">
        <SelectValue placeholder={label(value)} />
      </SelectTrigger>
      <SelectContent align="end" className="min-w-28">
        <SelectGroup>
          {periods.map((p) => (
            <SelectItem key={p} value={p} label={label(p)} />
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function NumberStat({
  question,
  period,
  buckets,
  bridged,
  done,
  start,
  valueOn,
}: {
  question: Question;
  period: StatsPeriod;
  buckets: StatsBucket[];
  bridged: Set<DateKey>;
  done: Set<DateKey>;
  start: DateKey;
  valueOn: (day: DateKey) => number | undefined;
}) {
  const { t, i18n } = useTranslation();
  const unit = statsUnit(period);
  // 막대 값: 하루면 그날 답, 주·달이면 그 안의 답 평균
  const values = buckets.map((b) => mean(b.days.map(valueOn)));
  // 광고로 이어간 날(하루 막대만): 왼쪽·오른쪽에서 가장 가까운 답의 평균 (한쪽만 있으면 그 값)
  const filled = values.map((v, i) => {
    if (unit !== 'day' || v !== undefined || !bridged.has(buckets[i].days[0])) return undefined;
    const before = values.slice(0, i).findLast((x) => x !== undefined);
    const after = values.slice(i + 1).find((x) => x !== undefined);
    return mean([before, after]);
  });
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
  // 질문 옆에 짧게: "12월 4일", "11/3~11/9", "2026년 3월"
  const slash = (d: DateKey) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  const short = (i: number) => {
    const days = buckets[i].days;
    if (unit === 'day') return formatMonthDay(days[0], i18n.language);
    if (unit === 'week') return `${slash(days[0])}~${slash(days[days.length - 1])}`;
    return formatMonth(days[0], i18n.language);
  };
  // 화면 낭독기로 읽을 때는 길게: "12월 4일 (금)", "11월 3일~9일"
  const when = (i: number) => {
    const days = buckets[i].days;
    if (unit === 'day') return formatShortDay(days[0], i18n.language);
    if (unit === 'week') return formatDayRange(days[0], days[days.length - 1], i18n.language);
    return formatMonth(days[0], i18n.language);
  };
  // 값이 없는 막대: 쉬는 날 / 인증했지만 답 없음 / 시작 전 / 오늘 아직 / 놓침 (주·달은 기록 없음)
  const emptyText = (days: DateKey[]) => {
    if (unit === 'day' && bridged.has(days[0])) return t('bridge.record');
    if (days.some((d) => done.has(d))) return t('stats.noAnswer');
    if (days[days.length - 1] < start) return t('stats.beforeStart');
    if (unit !== 'day') return t('stats.empty');
    return days[0] === toDateKey() ? t('stats.notYet') : t('records.missed');
  };
  const valueText = (i: number) => {
    const v = values[i];
    if (v === undefined) return emptyText(buckets[i].days);
    return unit === 'day' ? format(v) : `${t('cheer.average')} ${format(Math.round(v * 10) / 10)}`;
  };
  // 상승/하락 대신 응원 한마디 (종류마다 15개, 날마다 바뀌어요)
  const kind = cheerKind(values);
  const cheer = kind ? t(`cheer.${kind}${cheerIndex(question.id)}` as 'cheer.up1') : null;

  return (
    <View className="gap-2">
      {/* 누른 막대의 값은 질문 오른쪽에 (평균·최고 값은 그래프 위에) */}
      <QuestionRow title={question.text}>
        {selected >= 0 ? (
          <>
            {short(selected)} · <Value>{valueText(selected)}</Value>
          </>
        ) : null}
      </QuestionRow>
      {average === undefined ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          <Cheer text={cheer} />
          <DailyBarChart
            labels={buckets.map((_, i) => label(i))}
            values={values}
            filled={filled}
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
      <QuestionRow title={question.text}>
        {answered.length ? <Value>{t('stats.yesOf', { yes, total: answered.length })}</Value> : null}
      </QuestionRow>
      {answered.length === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          <Cheer text={cheer} />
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

/** 질문 한 줄: 왼쪽 질문(굵게), 오른쪽 값(작은 회색 글자, 값만 검정). 값이 생기고 없어져도 줄은 그대로 */
function QuestionRow({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-3">
      <Text className="flex-1 font-semibold">{title}</Text>
      {children ? <Text className="text-muted-foreground shrink-0 text-sm">{children}</Text> : null}
    </View>
  );
}

/** 응원 한마디 (오른쪽, ✨ 파란 글자만) */
function Cheer({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View className="flex-row items-center justify-end gap-1">
      <Icon as={Sparkles} className="text-primary size-3" />
      <Text className="text-primary text-xs font-medium">{text}</Text>
    </View>
  );
}

/** 요약 안의 값: 같은 크기, 검정 */
function Value({ children }: { children: ReactNode }) {
  return <Text className="text-foreground text-sm font-medium">{children}</Text>;
}
