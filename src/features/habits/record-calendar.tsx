import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { BridgeOffer } from '@/features/check-in/bridge-offer';
import { localeTag } from '@/i18n';
import { formatClock, formatShortDay, weekdayInitial } from '@/lib/dates';
import { ChevronLeft, ChevronRight } from '@/lib/icons';
import { bridgeableGap } from '@/lib/bridge';
import { isMilestone } from '@/lib/posts';
import { formatAnswer } from '@/lib/questions';
import { addDays, thisWeek, toDateKey, type DateKey } from '@/lib/streak';
import { cn } from '@/lib/utils';
import { useAppStore, useCheckInDays, type CheckIn, type Habit } from '@/store/app-store';

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (year: number, month: number, day: number): DateKey => `${year}-${pad(month + 1)}-${pad(day)}`;

/** 날짜마다 그날의 인증과, 그날이 연속 며칠째였는지 */
function useRecords(habitId: string): Map<DateKey, { checkIn: CheckIn; run: number }> {
  const checkIns = useAppStore((s) => s.checkIns);
  return useMemo(() => {
    const asc = checkIns.filter((c) => c.habitId === habitId).sort((a, b) => a.day.localeCompare(b.day));
    const map = new Map<DateKey, { checkIn: CheckIn; run: number }>();
    let run = 0;
    let prev: DateKey | null = null;
    for (const c of asc) {
      run = prev !== null && addDays(prev, 1) === c.day ? run + 1 : 1;
      prev = c.day;
      map.set(c.day, { checkIn: c, run });
    }
    return map;
  }, [checkIns, habitId]);
}

/**
 * 최근 기록: 달력. 날짜에 색으로만 표시해요 (테두리·기울기 없이 작은 동그라미).
 * - 인증한 날: 옅은 파랑, 7·30·50…일 달성한 날: 진한 파랑
 * - 광고로 이어간 날(놓쳐서 패널티로 광고를 본 날): 회색
 * - 아직 이을 수 있는 놓친 날(최근 1~7일): 점선. 누르면 아래에서 바로 광고 보고 이어가기
 * - 오늘은 굵게 밑줄
 * 날짜를 누르면 아래에 그날이 며칠째인지와 질문 답·한마디·사진. 사진을 누르면 그 게시물로 (뒤로 가면 여기).
 * 처음엔 가장 최근 기록이 골라져 있어요. 위 화살표로 지난달을 볼 수 있어요.
 */
export function RecordCalendar({ habit }: { habit: Habit }) {
  const { t, i18n } = useTranslation();
  const records = useRecords(habit.id);
  const days = useCheckInDays(habit.id);
  const gap = useMemo(() => bridgeableGap(days), [days]);
  const missed = useMemo(() => new Set(gap?.missed ?? []), [gap]);
  const today = toDateKey();
  const latest = useMemo(() => [...records.keys()].sort().pop() ?? null, [records]);
  const [selected, setSelected] = useState<DateKey | null>(latest);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const atCurrentMonth = month.year === new Date().getFullYear() && month.month === new Date().getMonth();

  // 이 달의 칸: 앞은 빈칸(일요일부터), 그다음 1일부터 말일까지
  const first = new Date(month.year, month.month, 1);
  const daysInMonth = new Date(month.year, month.month + 1, 0).getDate();
  const cells: (DateKey | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => keyOf(month.year, month.month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const weekdays = thisWeek(today);
  const monthTitle = new Intl.DateTimeFormat(localeTag(i18n.language), { year: 'numeric', month: 'long' }).format(first);
  const moveMonth = (delta: number) =>
    setMonth((m) => {
      const d = new Date(m.year, m.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const picked = selected ? records.get(selected) : undefined;
  const answered = picked ? (habit.questions ?? []).filter((q) => picked.checkIn.answers?.[q.id] !== undefined) : [];

  return (
    <View className="gap-4">
      {/* 달 이름과 화살표 */}
      <View className="flex-row items-center">
        <Text className="flex-1 text-base font-semibold">{monthTitle}</Text>
        <Button variant="ghost" size="icon" accessibilityLabel={t('records.prevMonth')} onPress={() => moveMonth(-1)}>
          <Icon as={ChevronLeft} className="size-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={atCurrentMonth}
          accessibilityLabel={t('records.nextMonth')}
          onPress={() => moveMonth(1)}>
          <Icon as={ChevronRight} className={cn('size-5', atCurrentMonth && 'text-muted-foreground/40')} />
        </Button>
      </View>

      <View className="gap-1">
        <View className="flex-row">
          {weekdays.map((d) => (
            <Text key={d} className="text-muted-foreground flex-1 text-center text-xs font-medium">
              {weekdayInitial(d, i18n.language)}
            </Text>
          ))}
        </View>
        {weeks.map((week, w) => (
          <View key={w} className="flex-row">
            {week.map((day, i) => {
              if (!day) return <View key={`e${i}`} className="aspect-square flex-1" />;
              const record = records.get(day);
              const date = Number(day.slice(8));
              const future = day > today;
              const isMissed = !record && missed.has(day);
              const isSelected = day === selected;
              if (!record && !isMissed) {
                return (
                  <View key={day} className="aspect-square flex-1 items-center justify-center">
                    <Text
                      className={cn(
                        'text-sm tabular-nums',
                        day === today ? 'text-foreground font-bold underline' : future ? 'text-subtle/60' : 'text-muted-foreground',
                      )}>
                      {date}
                    </Text>
                  </View>
                );
              }
              const bridged = !!record?.checkIn.bridged;
              const milestone = !!record && !bridged && isMilestone(record.run);
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${formatShortDay(day, i18n.language)}, ${
                    record
                      ? bridged
                        ? `${t('bridge.record')}, ${t('records.dayLabel', { days: record.run })}`
                        : t('records.dayLabel', { days: record.run })
                      : t('records.missed')
                  }`}
                  onPress={() => setSelected(day)}
                  className="aspect-square flex-1 items-center justify-center">
                  {/* 고른 날은 가는 검정 테두리 */}
                  <View className={cn('rounded-full border p-0.5', isSelected ? 'border-foreground' : 'border-transparent')}>
                    <View
                      className={cn(
                        'size-8 items-center justify-center rounded-full',
                        milestone ? 'bg-primary' : bridged ? 'bg-foreground/10' : record ? 'bg-primary/15' : 'border-muted-foreground/50 border border-dashed',
                      )}>
                      <Text
                        className={cn(
                          'text-sm tabular-nums',
                          milestone
                            ? 'text-primary-foreground font-bold'
                            : record && !bridged
                              ? 'text-primary font-bold'
                              : 'text-muted-foreground font-semibold',
                        )}>
                        {date}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* 색 설명 */}
      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
        <View className="flex-row items-center gap-1.5">
          <View className="bg-primary/15 size-3 rounded-full" />
          <Text className="text-muted-foreground text-xs">{t('records.legendDone')}</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="bg-foreground/10 size-3 rounded-full" />
          <Text className="text-muted-foreground text-xs">{t('bridge.record')}</Text>
        </View>
        {missed.size > 0 ? (
          <View className="flex-row items-center gap-1.5">
            <View className="border-muted-foreground/50 size-3 rounded-full border border-dashed" />
            <Text className="text-muted-foreground text-xs">{t('records.missed')}</Text>
          </View>
        ) : null}
      </View>

      {/* 고른 날의 기록 */}
      {picked ? (
        <View className="flex-row gap-3">
          <View className="min-w-0 flex-1 gap-1">
            <View className="flex-row flex-wrap items-baseline gap-x-2">
              <Text className="text-sm font-semibold">{formatShortDay(picked.checkIn.day, i18n.language)}</Text>
              <Text className="text-primary text-sm font-semibold">{t('records.dayLabel', { days: picked.run })}</Text>
              {picked.checkIn.bridged ? (
                <Text className="text-muted-foreground text-sm">{t('bridge.record')}</Text>
              ) : (
                <Text className="text-muted-foreground text-sm tabular-nums">{formatClock(picked.checkIn.at, i18n.language)}</Text>
              )}
            </View>
            {answered.map((q) => (
              <View key={q.id} className="flex-row items-baseline gap-2">
                <Text className="text-muted-foreground min-w-0 flex-1 text-sm">{q.text}</Text>
                <Text className="text-sm font-semibold tabular-nums">{formatAnswer(q, picked.checkIn.answers![q.id], t)}</Text>
              </View>
            ))}
            {picked.checkIn.note ? <Text className="text-sm">“{picked.checkIn.note}”</Text> : null}
          </View>
          {picked.checkIn.photoUri ? (
            // 사진을 누르면 그날의 게시물로 (뒤로 가면 이 화면)
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={t('records.openPost')}
              onPress={() => router.push({ pathname: '/post/[id]', params: { id: `c-${picked.checkIn.id}` } })}>
              <Image source={photoSource(picked.checkIn.photoUri)} className="size-20 rounded-xl" resizeMode="cover" />
            </Pressable>
          ) : null}
        </View>
      ) : selected && missed.has(selected) ? (
        // 놓친 날: 광고를 보면 이어져요 (패널티)
        <View className="gap-3">
          <View className="flex-row items-baseline gap-2">
            <Text className="text-sm font-semibold">{formatShortDay(selected, i18n.language)}</Text>
            <Text className="text-muted-foreground text-sm">{t('records.missed')}</Text>
          </View>
          <BridgeOffer habitId={habit.id} />
        </View>
      ) : records.size === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('habit.noRecords')}</Text>
      ) : null}
    </View>
  );
}
