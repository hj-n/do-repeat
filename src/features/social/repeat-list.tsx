import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { Person } from '@/data/sample-people';
import { coverOf, HabitCover } from '@/features/habits/habit-cover';
import { habitTitle } from '@/lib/habits';
import { Check } from '@/lib/icons';
import { habitKey } from '@/lib/posts';
import { cn } from '@/lib/utils';
import { bridgeableGap } from '@/lib/bridge';
import { useCheckInDays, useStreak, type Habit } from '@/store/app-store';

/**
 * 프로필에서 "반복"을 누르면 펼쳐지는 목록: 그림 · 이름 · N일 연속 (칸 없이 글자만).
 * 한 줄을 누르면 아래 격자에 그 반복의 게시물만 보여요 (고른 줄은 굵게 + 체크, 다시 누르면 전체).
 */
function RepeatLine({
  title,
  cover,
  days,
  missed = 0,
  selected,
  onPress,
}: {
  title: string;
  cover: string;
  days: number;
  missed?: number;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      aria-selected={selected}
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center gap-3 py-1.5">
      <HabitCover uri={cover} className="size-8 rounded-lg" />
      <Text className={cn('min-w-0 flex-1 text-[15px]', selected ? 'font-bold' : 'font-medium')} numberOfLines={1}>
        {title}
      </Text>
      <Text className="text-muted-foreground text-sm tabular-nums">
        {days > 0 ? t('streak.day', { count: days }) : missed > 0 ? t('bridge.missed', { count: missed }) : t('streak.start')}
      </Text>
      <View className="w-4 items-end">{selected ? <Icon as={Check} className="size-4" /> : null}</View>
    </Pressable>
  );
}

/** 고른 반복 (habitKey) 과 바꾸기. 같은 줄을 다시 누르면 null (전체) */
type Pick = { selected: string | null; onSelect: (key: string | null) => void };

/** 내 반복 한 줄 */
function MyRepeatLine({ habit, selected, onSelect }: { habit: Habit } & Pick) {
  const { t } = useTranslation();
  const streak = useStreak(habit.id);
  const days = useCheckInDays(habit.id);
  // 놓친 날이 1~7일이면 "N일 놓침" (홈과 같아요)
  const paused = streak.current === 0;
  const gap = useMemo(() => (paused ? bridgeableGap(days) : null), [paused, days]);
  const key = habitKey(habit);
  return (
    <RepeatLine
      title={habitTitle(habit, t)}
      cover={coverOf(habit)}
      days={streak.current}
      missed={gap?.missed.length}
      selected={selected === key}
      onPress={() => onSelect(selected === key ? null : key)}
    />
  );
}

export function MyRepeatList({ habits, ...pick }: { habits: Habit[] } & Pick) {
  return (
    <View>
      {habits.map((habit) => (
        <MyRepeatLine key={habit.id} habit={habit} {...pick} />
      ))}
    </View>
  );
}

export function PersonRepeatList({ person, selected, onSelect }: { person: Person } & Pick) {
  const { t } = useTranslation();
  return (
    <View>
      {person.habits.map((habit, i) => {
        const key = habitKey(habit);
        return (
          <RepeatLine
            key={i}
            title={habitTitle(habit, t)}
            cover={coverOf(habit)}
            days={habit.streak}
            selected={selected === key}
            onPress={() => onSelect(selected === key ? null : key)}
          />
        );
      })}
    </View>
  );
}
