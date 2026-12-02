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

import { WeekLetters } from './week-letters';

/** 홈의 반복 한 줄: 이름 · 이번 주 · N일 연속 · 체크 버튼 */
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

  return (
    <View className="flex-row items-center gap-4 py-4">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${name}, ${t('habit.details')}`}
        onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
        className="flex-1 gap-2">
        <View className="flex-row items-baseline gap-2">
          <Text className="shrink-0 text-[17px] font-semibold" numberOfLines={1}>
            {name}
          </Text>
          <Text className="text-muted-foreground shrink text-sm" numberOfLines={1}>
            {habit.place?.name ?? t(`method.${habit.method}`)}
          </Text>
        </View>
        <WeekLetters days={days} bridged={bridged} />
      </Pressable>

      {/* 큰 숫자는 연속, 그 아래 총 횟수. 끊겨도 0 대신 "오늘부터"와 쌓인 횟수가 보여요 */}
      <View
        accessible
        accessibilityLabel={[
          streak.current > 0
            ? t('streak.day', { count: streak.current })
            : gap
              ? `${t('streak.day', { count: gap.streakBefore })}, ${t('bridge.missed', { count: gap.missed.length })}`
              : t('streak.start'),
          streak.total > 0 && !gap ? t('streak.total', { count: streak.total }) : null,
        ]
          .filter(Boolean)
          .join(', ')}
        className="min-w-16 items-center">
        {streak.current > 0 ? (
          <>
            <Text className="text-primary text-2xl leading-7 font-bold tabular-nums">{streak.current}</Text>
            <Text className="text-muted-foreground text-xs font-medium">{t('streak.unit')}</Text>
          </>
        ) : gap ? (
          // 멈춤: 숫자는 회색, 아래에 놓친 날
          <>
            <Text className="text-muted-foreground text-2xl leading-7 font-bold tabular-nums">{gap.streakBefore}</Text>
            <Text className="text-muted-foreground text-xs font-medium">{t('streak.unit')}</Text>
          </>
        ) : (
          <Text className="text-muted-foreground text-sm font-semibold">{t('streak.start')}</Text>
        )}
        {gap ? (
          <Text className="text-destructive text-xs font-medium">{t('bridge.missed', { count: gap.missed.length })}</Text>
        ) : streak.total > 0 ? (
          <Text className="text-muted-foreground/80 text-xs tabular-nums">{t('streak.total', { count: streak.total })}</Text>
        ) : null}
      </View>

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
