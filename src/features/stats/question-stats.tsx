import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { localeTag } from '@/i18n';
import { formatShortDay } from '@/lib/dates';
import { cheerIndex, cheerKind, yesCheerKind } from '@/lib/cheer';
import { Sparkles } from '@/lib/icons';
import { withUnit } from '@/lib/questions';
import { lastDays, type DateKey } from '@/lib/streak';
import { useAppStore, type AnswerValue, type Habit, type Question } from '@/store/app-store';

import { DailyBarChart } from './daily-bar-chart';

/** 통계를 보는 기간 */
export const STATS_DAYS = 14;

/**
 * 기록 항목의 통계 (최근 14일). 질문마다 세 줄로 간단하게, 글자 크기는 모두 같게:
 * 1. 질문 (굵게)
 * 2. 요약(작게) + 오른쪽에 응원 한마디(✨, 파란 글자만, 테두리 없이)
 *    숫자 질문: "평균 6잔 · 최고 8잔", 막대를 누르면 그날 값 ("12월 4일 (금) · 4잔"), 다시 누르면 요약으로
 *    예/아니오 질문: "13일 중 10일"
 * 3. 숫자 질문은 날짜별 막대(ggaction, daily-bar-chart.tsx), 예/아니오 질문은 비율 막대
 */
export function QuestionStats({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const checkIns = useAppStore((s) => s.checkIns);
  const questions = habit.questions ?? [];
  const days = lastDays(STATS_DAYS);
  const byDay = new Map(checkIns.filter((c) => c.habitId === habit.id).map((c) => [c.day, c.answers]));
  const answersFor = (q: Question) => days.map((d) => byDay.get(d)?.[q.id]);
  const anyAnswer = questions.some((q) => answersFor(q).some((v) => v !== undefined));

  if (questions.length === 0) return null;
  if (!anyAnswer) return <Text className="text-muted-foreground text-sm">{t('stats.empty')}</Text>;

  return (
    <View className="gap-8">
      {questions.map((q) =>
        q.type === 'number' ? (
          <NumberStat key={q.id} question={q} days={days} values={answersFor(q)} />
        ) : (
          <YesNoStat key={q.id} question={q} values={answersFor(q)} />
        ),
      )}
    </View>
  );
}

function NumberStat({ question, days, values }: { question: Question; days: DateKey[]; values: (AnswerValue | undefined)[] }) {
  const { t, i18n } = useTranslation();
  const numbers = values.map((v) => (typeof v === 'number' ? v : undefined));
  const logged = numbers.filter((v): v is number => v !== undefined);
  // 처음엔 아무 날도 안 골라서 요약이 보여요. 막대를 누르면 그날 값, 같은 막대를 다시 누르면 요약으로
  const [selected, setSelected] = useState(-1);

  // "평균 51.7분": 한글 단위는 숫자에 붙여요
  const format = (n: number) =>
    withUnit(new Intl.NumberFormat(localeTag(i18n.language), { maximumFractionDigits: 1 }).format(n), question.unit);
  const best = logged.length ? Math.max(...logged) : 0;
  const average = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
  const selectedValue = selected >= 0 ? numbers[selected] : undefined;
  // 상승/하락 대신 응원 한마디 (종류마다 15개, 날마다 바뀌어요)
  const kind = cheerKind(numbers);
  const cheer = kind ? t(`cheer.${kind}${cheerIndex(question.id)}` as 'cheer.up1') : null;

  return (
    <View className="gap-2">
      <Text className="font-semibold">{question.text}</Text>
      {logged.length === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          <SummaryRow cheer={cheer}>
            {selected >= 0 ? (
              <>
                {formatShortDay(days[selected], i18n.language)} ·{' '}
                <Value>{selectedValue === undefined ? t('stats.noAnswer') : format(selectedValue)}</Value>
              </>
            ) : (
              <>
                {t('stats.average')} <Value>{format(average)}</Value> · {t('stats.best')} <Value>{format(best)}</Value>
              </>
            )}
          </SummaryRow>
          <DailyBarChart
            labels={days.map((d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`)}
            values={numbers}
            selected={selected}
            onSelect={(i) => setSelected((current) => (current === i ? -1 : i))}
            averageLabel={t('cheer.average')}
            describe={(i) =>
              `${formatShortDay(days[i], i18n.language)}, ${numbers[i] === undefined ? t('stats.noAnswer') : format(numbers[i]!)}`
            }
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
function SummaryRow({ cheer, children }: { cheer: string | null; children: ReactNode }) {
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <Text className="text-muted-foreground text-sm">{children}</Text>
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
