import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { localeTag } from '@/i18n';
import { formatShortDay } from '@/lib/dates';
import { cheerIndex, cheerKind, yesCheerKind } from '@/lib/cheer';
import { lastDays, type DateKey } from '@/lib/streak';
import { useAppStore, type AnswerValue, type Habit, type Question } from '@/store/app-store';

import { DailyBarChart } from './daily-bar-chart';
import { Figure } from './figure';

/** 통계를 보는 기간 */
export const STATS_DAYS = 14;

/**
 * 매일 질문의 통계 (최근 14일).
 * 숫자 질문: 평균·최고·기록한 날 + 날짜별 막대. 예/아니오 질문: "N일 중 M일" + 비율 막대.
 * 막대 그래프는 ggaction으로 그려요 (daily-bar-chart.tsx).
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
  const lastLogged = numbers.map((v, i) => (v === undefined ? -1 : i)).reduce((a, b) => Math.max(a, b), -1);
  const [selected, setSelected] = useState(lastLogged);

  const format = (n: number) =>
    new Intl.NumberFormat(localeTag(i18n.language), { maximumFractionDigits: 1 }).format(n) +
    (question.unit ? ` ${question.unit}` : '');
  const best = logged.length ? Math.max(...logged) : 0;
  const average = logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0;
  const selectedValue = selected >= 0 ? numbers[selected] : undefined;
  // 상승/하락 대신 응원 문구 (종류마다 5개, 날마다 바뀌어요)
  const kind = cheerKind(numbers);
  const cheer = kind ? t(`cheer.${kind}${cheerIndex(question.id)}` as 'cheer.up1') : null;

  return (
    <View className="gap-3">
      <Text className="font-semibold">{question.text}</Text>
      {logged.length === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('stats.noAnswer')}</Text>
      ) : (
        <>
          <View className="flex-row flex-wrap gap-x-6 gap-y-2">
            <Figure label={t('stats.average')} value={format(average)} />
            <Figure label={t('stats.best')} value={format(best)} />
            <Figure label={t('stats.logged')} value={t('stats.loggedDays', { count: logged.length })} />
          </View>

          {/* 고른 날의 값 (막대를 누르면 바뀌어요) */}
          <Text className="text-muted-foreground text-sm">
            {selected >= 0
              ? `${formatShortDay(days[selected], i18n.language)} · ${
                  selectedValue === undefined ? t('stats.noAnswer') : format(selectedValue)
                }`
              : ' '}
          </Text>

          <DailyBarChart
            labels={days.map((d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`)}
            values={numbers}
            selected={selected}
            onSelect={setSelected}
            cheer={cheer}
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
          <View className="flex-row flex-wrap items-baseline gap-x-2">
            <Text className="text-lg font-semibold">{t('stats.yesOf', { yes, total: answered.length })}</Text>
            {cheer ? <Text className="text-primary text-sm font-semibold">{cheer}</Text> : null}
          </View>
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

/** 숫자 하나: 작은 이름표 위에 값 */
