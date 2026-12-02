import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { weekdayInitial } from '@/lib/dates';
import { thisWeek, toDateKey, type DateKey } from '@/lib/streak';
import { cn } from '@/lib/utils';

/** 이번 주 요일 글자 (색 없이): 한 날은 검정 굵게, 광고로 이어간 날은 회색 굵게, 안 한 날은 옅은 회색, 아직 안 온 날은 더 옅게, 오늘은 밑줄 */
export function WeekLetters({ days, bridged = [] }: { days: DateKey[]; bridged?: DateKey[] }) {
  const { t, i18n } = useTranslation();
  const done = new Set(days);
  const kept = new Set(bridged);
  const today = toDateKey();
  const week = thisWeek(today);

  return (
    <View
      className="flex-row items-center gap-1.5"
      accessible
      accessibilityLabel={t('home.thisWeekCount', { count: week.filter((d) => done.has(d)).length })}>
      {week.map((day) => (
        <Text
          key={day}
          className={cn(
            'w-3 text-center text-xs font-medium',
            kept.has(day)
              ? 'text-muted-foreground font-bold'
              : done.has(day)
                ? 'text-foreground font-bold'
                : day > today
                  ? 'text-subtle/60'
                  : 'text-subtle',
            day === today && 'underline'
          )}>
          {weekdayInitial(day, i18n.language)}
        </Text>
      ))}
    </View>
  );
}
