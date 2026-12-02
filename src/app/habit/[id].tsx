import { Redirect, useLocalSearchParams } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { HabitNameEditor } from '@/features/habits/name-editor';
import { PlaceChanger } from '@/features/habits/place-changer';
import { QuestionEditor } from '@/features/questions/question-editor';
import { Figure } from '@/features/stats/figure';
import { QuestionStats } from '@/features/stats/question-stats';
import { formatClock, formatShortDay } from '@/lib/dates';
import { habitCategory } from '@/lib/categories';
import { habitTitle } from '@/lib/habits';
import { formatAnswer } from '@/lib/questions';
import { useAppStore, useHabit, useStreak } from '@/store/app-store';

const RECENT_COUNT = 7;

/** 반복 자세히: 장소(주소), 매일 질문 설정, 최근 기록 */
export default function HabitScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const habit = useHabit(id);
  const checkIns = useAppStore((s) => s.checkIns);
  const streak = useStreak(id ?? '');
  if (!habit) return <Redirect href="/home" />;

  const recent = checkIns
    .filter((c) => c.habitId === habit.id)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, RECENT_COUNT);
  const questions = habit.questions ?? [];

  return (
    <Screen>
      <TopBar title={habitTitle(habit, t)} subtitle={t(`method.${habit.method}`)} />

      {/* 지금 연속 · 가장 길었던 연속 · 지금까지 한 날 */}
      <View className="flex-row gap-x-6">
        <Figure label={t('habit.current')} value={t('stats.loggedDays', { count: streak.current })} />
        <Figure label={t('habit.best')} value={t('stats.loggedDays', { count: streak.best })} />
        <Figure label={t('habit.total')} value={t('streak.times', { count: streak.total })} />
      </View>

      {/* 이름은 바꿀 수 있고, 분류는 만들 때 정한 그대로예요 (둘러보기에서 이 분류로 묶여요) */}
      <Section title={t('habit.name')}>
        <HabitNameEditor habit={habit} />
        <View className="flex-row items-baseline gap-2 pt-3">
          <Text className="text-muted-foreground text-sm">{t('category.label')}</Text>
          <Text className="text-sm font-semibold">{t(`categories.${habitCategory(habit)}`)}</Text>
        </View>
      </Section>

      <Section title={t('habit.place')} optional>
        <PlaceChanger habit={habit} />
      </Section>

      <Section title={t('habit.questions')} optional>
        <QuestionEditor habit={habit} />
      </Section>

      {questions.length > 0 ? (
        <Section title={`${t('stats.title')} · ${t('stats.range')}`}>
          <QuestionStats habit={habit} />
        </Section>
      ) : null}

      <Section title={t('habit.recent')}>
        {recent.length === 0 ? <Text className="text-muted-foreground text-sm">{t('habit.noRecords')}</Text> : null}
        {recent.map((c, i) => {
          const answered = questions.filter((q) => c.answers?.[q.id] !== undefined);
          if (c.bridged) {
            // 광고로 이어간 날: 날짜와 한 줄만
            return (
              <Fragment key={c.id}>
                {i > 0 ? <Separator /> : null}
                <View className="flex-row items-baseline gap-2 py-3">
                  <Text className="text-muted-foreground text-sm font-semibold">{formatShortDay(c.day, i18n.language)}</Text>
                  <Text className="text-muted-foreground text-sm">{t('bridge.record')}</Text>
                </View>
              </Fragment>
            );
          }
          return (
            <Fragment key={c.id}>
              {i > 0 ? <Separator /> : null}
              <View className="flex-row gap-3 py-3">
                <View className="flex-1 gap-1">
                  <View className="flex-row items-baseline gap-2">
                    <Text className="text-sm font-semibold">{formatShortDay(c.day, i18n.language)}</Text>
                    <Text className="text-muted-foreground text-sm tabular-nums">{formatClock(c.at, i18n.language)}</Text>
                  </View>
                  {answered.map((q) => (
                    <View key={q.id} className="flex-row gap-2">
                      <Text className="text-muted-foreground flex-1 text-sm">{q.text}</Text>
                      <Text className="text-sm font-semibold">{formatAnswer(q, c.answers![q.id], t)}</Text>
                    </View>
                  ))}
                  {c.note ? <Text className="text-sm">{c.note}</Text> : null}
                </View>
                {c.photoUri ? (
                  <Image
                    source={photoSource(c.photoUri)}
                    className="size-14 rounded-md"
                    resizeMode="cover"
                    accessibilityLabel={t('method.photo')}
                  />
                ) : null}
              </View>
            </Fragment>
          );
        })}
      </Section>
    </Screen>
  );
}

/** 구역 제목. 없어도 되는 구역은 제목 옆에 작게 "선택" */
function Section({ title, optional, children }: { title: string; optional?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View className="gap-2">
      <View className="flex-row items-baseline gap-1.5">
        <Text variant="muted" className="font-medium">
          {title}
        </Text>
        {optional ? <Text className="text-muted-foreground/70 text-xs">{t('common.optional')}</Text> : null}
      </View>
      {children}
    </View>
  );
}
