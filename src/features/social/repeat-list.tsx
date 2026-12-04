import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { Person } from '@/data/sample-people';
import { coverOf, HabitCover } from '@/features/habits/habit-cover';
import { habitTitle } from '@/lib/habits';
import { bridgeableGap } from '@/lib/bridge';
import { useCheckInDays, useStreak, type Habit } from '@/store/app-store';

/** 프로필에서 "반복"을 누르면 펼쳐지는 목록: 이름 · N일 연속 (칸 없이 글자만) */
function RepeatLine({
  title,
  cover,
  days,
  missed = 0,
  onPress,
}: {
  title: string;
  cover: string;
  days: number;
  missed?: number;
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'link' : undefined}
      onPress={onPress}
      className="flex-row items-center gap-3 py-1.5">
      <HabitCover uri={cover} className="size-8 rounded-lg" />
      <Text className="min-w-0 flex-1 text-[15px] font-medium" numberOfLines={1}>
        {title}
      </Text>
      <Text className="text-muted-foreground text-sm tabular-nums">
        {days > 0 ? t('streak.day', { count: days }) : missed > 0 ? t('bridge.missed', { count: missed }) : t('streak.start')}
      </Text>
    </Pressable>
  );
}

/** 내 반복 한 줄: 누르면 반복 자세히 */
function MyRepeatLine({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const streak = useStreak(habit.id);
  const days = useCheckInDays(habit.id);
  // 놓친 날이 1~7일이면 "N일 놓침" (홈과 같아요)
  const paused = streak.current === 0;
  const gap = useMemo(() => (paused ? bridgeableGap(days) : null), [paused, days]);
  return (
    <RepeatLine
      title={habitTitle(habit, t)}
      cover={coverOf(habit)}
      days={streak.current}
      missed={gap?.missed.length}
      onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
    />
  );
}

export function MyRepeatList({ habits }: { habits: Habit[] }) {
  return (
    <View>
      {habits.map((habit) => (
        <MyRepeatLine key={habit.id} habit={habit} />
      ))}
    </View>
  );
}

export function PersonRepeatList({ person }: { person: Person }) {
  const { t } = useTranslation();
  return (
    <View>
      {person.habits.map((habit, i) => (
        <RepeatLine key={i} title={habitTitle(habit, t)} cover={coverOf(habit)} days={habit.streak} />
      ))}
    </View>
  );
}
