import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { localeTag } from '@/i18n';
import { formatClock, formatShortDay, weekdayInitial } from '@/lib/dates';
import { ChevronLeft, ChevronRight } from '@/lib/icons';
import { isMilestone } from '@/lib/posts';
import { formatAnswer } from '@/lib/questions';
import { addDays, thisWeek, toDateKey, type DateKey } from '@/lib/streak';
import { cn } from '@/lib/utils';
import { useAppStore, type CheckIn, type Habit } from '@/store/app-store';

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (year: number, month: number, day: number): DateKey => `${year}-${pad(month + 1)}-${pad(day)}`;

/** 날짜마다 조금씩 다르게 기울인 도장 (-8° ~ 8°) */
function tilt(day: DateKey): number {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 17) - 8;
}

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
 * 최근 기록: 달력. 인증한 날짜 위에 도장(날짜마다 조금씩 기울어요).
 * 7·30·50…일 달성한 날은 채운 도장, 광고로 이어간 날은 점선 도장. 오늘은 굵게.
 * 도장을 누르면 아래에 그날의 질문 답·한마디·사진. 처음엔 가장 최근 기록이 골라져 있어요.
 * 위 화살표로 지난달을 볼 수 있어요.
 */
export function RecordCalendar({ habit }: { habit: Habit }) {
  const { t, i18n } = useTranslation();
  const records = useRecords(habit.id);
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
              if (!record) {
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
              const bridged = !!record.checkIn.bridged;
              const milestone = !bridged && isMilestone(record.run);
              const isSelected = day === selected;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${formatShortDay(day, i18n.language)}, ${t('records.dayLabel', { days: record.run })}`}
                  onPress={() => setSelected(day)}
                  className="aspect-square flex-1 items-center justify-center">
                  {/* 고른 날은 바깥에 검정 테두리 */}
                  <View className={cn('rounded-full border-2 p-0.5', isSelected ? 'border-foreground' : 'border-transparent')}>
                    <View
                      style={{ transform: [{ rotate: `${tilt(day)}deg` }] }}
                      className={cn(
                        'size-9 items-center justify-center rounded-full border-2',
                        bridged ? 'border-muted-foreground border-dashed' : 'border-primary',
                        milestone && 'bg-primary',
                      )}>
                      <Text
                        className={cn(
                          'text-sm font-bold tabular-nums',
                          bridged ? 'text-muted-foreground' : milestone ? 'text-primary-foreground' : 'text-primary',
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
            <Image
              source={photoSource(picked.checkIn.photoUri)}
              className="size-20 rounded-xl"
              resizeMode="cover"
              accessibilityLabel={t('method.photo')}
            />
          ) : null}
        </View>
      ) : records.size === 0 ? (
        <Text className="text-muted-foreground text-sm">{t('habit.noRecords')}</Text>
      ) : null}
    </View>
  );
}
