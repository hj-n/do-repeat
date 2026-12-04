import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { formatClock, formatShortDay } from '@/lib/dates';
import { isMilestone } from '@/lib/posts';
import { formatAnswer } from '@/lib/questions';
import { addDays, fromDateKey, toDateKey, type DateKey } from '@/lib/streak';
import { cn } from '@/lib/utils';
import { bridgeableGap } from '@/lib/bridge';
import { useAppStore, useCheckInDays, useStreak, type AnswerValue, type CheckIn, type Habit, type Question } from '@/store/app-store';

const PAGE = 7;
/** "최고"는 답이 이만큼 쌓였을 때부터 (첫 기록이 바로 최고가 되지 않게) */
const BEST_AFTER = 3;

type AnswerLine = { question: Question; value: AnswerValue; delta?: number; best: boolean };
type Entry = {
  checkIn: CheckIn;
  /** 그날이 연속 며칠째였는지 */
  run: number;
  milestone: boolean;
  answers: AnswerLine[];
  /** 이 기록과 그 전(더 예전) 기록 사이에 쉰 날 */
  restBefore: number;
};

const daysBetween = (a: DateKey, b: DateKey) => Math.round((fromDateKey(a).getTime() - fromDateKey(b).getTime()) / 86_400_000);

/** 날짜마다 조금씩 다르게 기울인 도장 (-8° ~ 8°) */
function tilt(day: DateKey): number {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 17) - 8;
}

/** 오래된 것부터 훑어서 며칠째, 지난번보다 얼마나, 최고인지를 붙이고 최근 것부터 돌려줘요 */
function buildEntries(checkIns: CheckIn[], questions: Question[]): Entry[] {
  const asc = [...checkIns].sort((a, b) => a.day.localeCompare(b.day));
  const previous: Record<string, number> = {};
  const best: Record<string, { value: number; count: number; index: number }> = {};
  let run = 0;
  let prevDay: DateKey | null = null;
  const entries: Entry[] = asc.map((c, index) => {
    run = prevDay !== null && addDays(prevDay, 1) === c.day ? run + 1 : 1;
    const restBefore = prevDay !== null ? Math.max(0, daysBetween(c.day, prevDay) - 1) : 0;
    prevDay = c.day;
    const answers: AnswerLine[] = [];
    for (const q of questions) {
      const value = c.answers?.[q.id];
      if (value === undefined || c.bridged) continue;
      let delta: number | undefined;
      if (q.type === 'number' && typeof value === 'number') {
        if (previous[q.id] !== undefined) delta = Math.round((value - previous[q.id]) * 10) / 10;
        previous[q.id] = value;
        const b = best[q.id] ?? { value: -Infinity, count: 0, index: -1 };
        b.count += 1;
        // 같은 최고값이면 더 최근 기록이 최고
        if (value >= b.value) Object.assign(b, { value, index });
        best[q.id] = b;
      }
      answers.push({ question: q, value, delta, best: false });
    }
    return { checkIn: c, run, milestone: !c.bridged && isMilestone(run), answers, restBefore };
  });
  // 최고 기록 표시 (답이 충분히 쌓였을 때만)
  for (const [qid, b] of Object.entries(best)) {
    if (b.count < BEST_AFTER) continue;
    const line = entries[b.index]?.answers.find((a) => a.question.id === qid);
    if (line) line.best = true;
  }
  return entries.reverse();
}

/** 작은 도장: 그날이 며칠째인지. 달성한 날은 채운 도장, 광고로 이어간 날·아직인 오늘은 점선 */
function MiniStamp({ days, day, tone }: { days: number; day: DateKey; tone: 'normal' | 'milestone' | 'bridged' | 'ghost' }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t('records.dayLabel', { days })}
      style={{ transform: [{ rotate: `${tilt(day)}deg` }] }}
      className={cn(
        'size-14 items-center justify-center rounded-full border-2',
        tone === 'milestone' && 'bg-primary border-primary',
        tone === 'normal' && 'border-primary bg-background',
        tone === 'bridged' && 'border-muted-foreground bg-background border-dashed',
        tone === 'ghost' && 'border-border bg-background border-dashed',
      )}>
      {/* 안쪽 가는 테두리: 인증 도장처럼 두 겹 */}
      {tone === 'normal' || tone === 'milestone' ? (
        <View
          className={cn('absolute inset-[3px] rounded-full border', tone === 'milestone' ? 'border-primary-foreground/50' : 'border-primary/40')}
        />
      ) : null}
      <Text
        className={cn(
          'text-lg font-extrabold leading-5 tabular-nums',
          tone === 'milestone' ? 'text-primary-foreground' : tone === 'normal' ? 'text-primary' : 'text-muted-foreground',
        )}>
        {days}
      </Text>
      <Text
        className={cn(
          'text-[9px] font-bold leading-3',
          tone === 'milestone' ? 'text-primary-foreground' : tone === 'normal' ? 'text-primary' : 'text-muted-foreground',
        )}>
        {t('records.dayUnit')}
      </Text>
    </View>
  );
}

/** 도장 사이를 잇는 선 (쉰 날은 점선) */
function Connector({ dashed = false, className }: { dashed?: boolean; className?: string }) {
  return <View className={cn('w-0 border-l-2', dashed ? 'border-border border-dashed' : 'border-primary/20', className)} />;
}

/**
 * 최근 기록: 도장 타임라인.
 * - 왼쪽 도장에 그날이 며칠째인지 (날짜마다 조금씩 기울어요). 7·30·50…일 달성한 날은 채운 도장
 * - 오늘 아직이면 맨 위에 점선 도장 "오늘 하면 N일째" (놓친 날을 이을 수 있으면 "이어가면 N일째")
 * - 숫자 답은 지난번보다 얼마나(+5), 지금까지 가장 높으면 "최고"
 * - 기록 사이 쉰 날은 점선과 "N일 쉼", 광고로 이어간 날은 점선 도장
 */
export function RecordTimeline({ habit }: { habit: Habit }) {
  const { t, i18n } = useTranslation();
  const checkIns = useAppStore((s) => s.checkIns);
  const streak = useStreak(habit.id);
  const days = useCheckInDays(habit.id);
  const [limit, setLimit] = useState(PAGE);
  const entries = useMemo(
    () => buildEntries(checkIns.filter((c) => c.habitId === habit.id), habit.questions ?? []),
    [checkIns, habit.id, habit.questions],
  );
  const shown = entries.slice(0, limit);
  // 오늘 아직이면 맨 위 점선 도장: 이어지는 중이면 다음 날 수, 놓친 날을 광고로 이을 수 있으면 이었을 때의 날 수, 아니면 다시 1일째
  const paused = !streak.doneToday && streak.current === 0;
  const gap = useMemo(() => (paused ? bridgeableGap(days) : null), [paused, days]);
  const today = streak.doneToday ? null : streak.current > 0 ? streak.current + 1 : gap ? gap.streakBefore + gap.missed.length + 1 : 1;
  const latest = entries[0]?.checkIn.day;
  const restToday = today !== null && latest ? Math.max(0, daysBetween(toDateKey(), latest) - 1) : 0;

  return (
    <View>
      {today !== null ? (
        <View className="flex-row gap-3">
          <View className="w-14 items-center">
            <MiniStamp days={today} day="today" tone="ghost" />
            {shown.length > 0 ? <Connector dashed className="h-5 flex-1" /> : null}
          </View>
          <View className="flex-1 justify-center pb-5 pt-2">
            <Text className="text-muted-foreground text-sm font-medium">
              {gap ? t('records.nextBridge', { days: today }) : t('records.next', { days: today })}
            </Text>
          </View>
        </View>
      ) : null}
      {/* 오늘과 가장 최근 기록 사이에 쉰 날 */}
      {restToday > 0 && shown.length > 0 ? (
        <View className="-mt-4 flex-row gap-3 pb-2">
          <View className="w-14 items-center">
            <Connector dashed className="h-6" />
          </View>
          <Text className="text-muted-foreground self-center text-xs">{t('records.rest', { count: restToday })}</Text>
        </View>
      ) : null}

      {entries.length === 0 && today === null ? (
        <Text className="text-muted-foreground text-sm">{t('habit.noRecords')}</Text>
      ) : null}

      {shown.map((entry, i) => {
        const c = entry.checkIn;
        const last = i === shown.length - 1;
        return (
          <View key={c.id}>
            <View className="flex-row gap-3">
              <View className="w-14 items-center">
                <MiniStamp
                  days={entry.run}
                  day={c.day}
                  tone={c.bridged ? 'bridged' : entry.milestone ? 'milestone' : 'normal'}
                />
                {!last ? <Connector className="my-1 flex-1" /> : null}
              </View>

              <View className="min-w-0 flex-1 gap-1 pb-5 pt-1">
                <View className="flex-row flex-wrap items-baseline gap-x-2">
                  <Text className="text-sm font-semibold">{formatShortDay(c.day, i18n.language)}</Text>
                  {c.bridged ? (
                    <Text className="text-muted-foreground text-sm">{t('bridge.record')}</Text>
                  ) : (
                    <Text className="text-muted-foreground text-sm tabular-nums">{formatClock(c.at, i18n.language)}</Text>
                  )}
                  {entry.milestone ? (
                    <Text className="text-primary text-xs font-bold">{t('records.milestone', { days: entry.run })}</Text>
                  ) : null}
                </View>
                {entry.answers.map((a) => (
                  <View key={a.question.id} className="flex-row items-baseline gap-1.5">
                    <Text className="text-muted-foreground min-w-0 flex-1 text-sm" numberOfLines={1}>
                      {a.question.text}
                    </Text>
                    <Text className="text-sm font-semibold tabular-nums">{formatAnswer(a.question, a.value, t)}</Text>
                    {a.delta ? (
                      <Text className="text-muted-foreground text-xs tabular-nums">{a.delta > 0 ? `+${a.delta}` : `−${Math.abs(a.delta)}`}</Text>
                    ) : null}
                    {a.best ? <Text className="text-primary text-xs font-bold">{t('records.best')}</Text> : null}
                  </View>
                ))}
                {c.note ? <Text className="text-sm">“{c.note}”</Text> : null}
              </View>

              {c.photoUri ? (
                <Image
                  source={photoSource(c.photoUri)}
                  className="mt-1 size-16 rounded-xl"
                  resizeMode="cover"
                  accessibilityLabel={t('method.photo')}
                />
              ) : null}
            </View>

            {/* 이 기록 전에 쉰 날 */}
            {!last && entry.restBefore > 0 ? (
              <View className="-mt-4 flex-row gap-3 pb-2">
                <View className="w-14 items-center">
                  <Connector dashed className="h-6" />
                </View>
                <Text className="text-muted-foreground self-center text-xs">{t('records.rest', { count: entry.restBefore })}</Text>
              </View>
            ) : null}
          </View>
        );
      })}

      {entries.length > limit ? (
        <Button variant="link" className="h-auto self-start px-0" onPress={() => setLimit((n) => n + PAGE)}>
          <Text className="text-foreground text-sm font-semibold">{t('records.more')}</Text>
        </Button>
      ) : null}
    </View>
  );
}
