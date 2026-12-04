import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { habitTitle } from '@/lib/habits';
import { Check } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { bridgeableGap } from '@/lib/bridge';
import { useBridgedDays, useCheckInDays, useStreak, type Habit } from '@/store/app-store';

import { coverOf, HabitCover } from './habit-cover';
import { WeekLetters } from './week-letters';

/**
 * 홈의 반복 한 줄 (인스타그램 목록처럼: 왼쪽 대표 사진, 굵은 이름, 아래 회색 한 줄, 오른쪽 버튼 하나).
 *   [사진] 운동  동네 헬스장              (✓)
 *          21일 연속 · 총 26번
 *          일 월 화 수 목 금 토
 * 연속은 숫자와 단위를 한 줄로("21일 연속"). 색은 인증한 버튼에만 써요.
 */
export function HabitRow({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const days = useCheckInDays(habit.id);
  const streak = useStreak(habit.id);
  const bridged = useBridgedDays(habit.id);
  // 놓친 날이 1~7일이면 연속이 "멈춤": 오늘 인증하면서 광고로 이을 수 있어요
  const paused = streak.current === 0;
  const gap = useMemo(() => (paused ? bridgeableGap(days) : null), [paused, days]);
  const name = habitTitle(habit, t);
  const done = streak.doneToday;
  const total = streak.total > 0 ? t('streak.total', { count: streak.total }) : null;

  // 연속 한 줄: [굵게] 21일 연속 · [회색] 총 26번
  const streakLine =
    streak.current > 0
      ? { strong: t('streak.day', { count: streak.current }), rest: total }
      : gap
        ? // 멈춤: 연속은 회색, 놓친 날은 진하게 (빨간색 없이)
          { muted: t('streak.day', { count: gap.streakBefore }), rest: t('bridge.missed', { count: gap.missed.length }), restStrong: true }
        : { muted: t('streak.start'), rest: total };

  return (
    <View className="flex-row items-center gap-4 py-4">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${name}, ${t('habit.details')}`}
        onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
        className="flex-1 flex-row items-center gap-3.5">
        <HabitCover uri={coverOf(habit)} className="size-14 rounded-2xl" />
        <View className="flex-1 gap-1.5">
          <View className="flex-row items-baseline gap-2">
            <Text className="shrink-0 text-[17px] font-semibold" numberOfLines={1}>
              {name}
            </Text>
            {habit.place ? (
              <Text className="text-muted-foreground shrink text-sm" numberOfLines={1}>
                {habit.place.name}
              </Text>
            ) : null}
          </View>

          <Text
            accessibilityLabel={[streakLine.strong ?? streakLine.muted, streakLine.rest].filter(Boolean).join(', ')}
            className="text-[15px]"
            numberOfLines={1}>
            {streakLine.strong ? (
              <Text className="text-[15px] font-semibold tabular-nums">{streakLine.strong}</Text>
            ) : (
              <Text className="text-muted-foreground text-[15px] font-semibold tabular-nums">{streakLine.muted}</Text>
            )}
            {streakLine.rest ? (
              <Text className={cn('text-sm', streakLine.restStrong ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                {` · ${streakLine.rest}`}
              </Text>
            ) : null}
          </Text>

          <WeekLetters days={days} bridged={bridged} />
        </View>
      </Pressable>

      <Button
        size="icon"
        variant={done ? 'default' : 'outline'}
        accessibilityLabel={`${name}, ${done ? t('home.checkedIn') : t('home.checkIn')}`}
        accessibilityState={{ disabled: done }}
        className="size-11 rounded-full sm:size-11"
        onPress={() => {
          if (!done) router.push({ pathname: '/check-in/[id]', params: { id: habit.id } });
        }}>
        <Icon as={Check} strokeWidth={2.6} className={cn('size-5', done ? 'text-primary-foreground' : 'text-subtle')} />
      </Button>
    </View>
  );
}
