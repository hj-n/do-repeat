import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { milestoneStops, nextMilestone } from '@/lib/posts';
import { cn } from '@/lib/utils';

/** 한 칸 너비: 양 끝 이름표("365일")가 잘리지 않게 이만큼 안쪽에서 시작해요 */
const STOP_WIDTH = 44;

/**
 * 달성 게시물의 선: 7일부터 365일까지 전체 길 위에 지금 어디까지 왔는지.
 * 오래 할수록 선이 더 많이 채워지고, 365일이면 끝까지 차요. 이번 달성 점만 크게.
 * 점은 같은 간격으로 놓아요 (날 수 비율이 아니라 순서).
 */
export function MilestoneTrack({ days }: { days: number }) {
  const { t } = useTranslation();
  const stops = milestoneStops(days);
  const at = (i: number) => (stops.length > 1 ? (i / (stops.length - 1)) * 100 : 0);
  const reached = Math.max(0, stops.indexOf(days));

  return (
    <View className="gap-3">
      <View style={{ height: 44, marginHorizontal: STOP_WIDTH / 2 }}>
        <View className="bg-border absolute inset-x-0 h-0.5" style={{ top: 7 }} />
        <View className="bg-primary absolute left-0 h-0.5" style={{ top: 7, width: `${at(reached)}%` }} />
        {stops.map((stop, i) => {
          const current = stop === days;
          const done = stop <= days;
          return (
            <View
              key={stop}
              className="absolute top-0 items-center gap-1.5"
              style={{ left: `${at(i)}%`, width: STOP_WIDTH, marginLeft: -STOP_WIDTH / 2 }}>
              <View
                className={cn(
                  'rounded-full',
                  current ? 'size-4' : 'mt-0.5 size-3',
                  done ? 'bg-primary' : 'border-subtle bg-background border-2'
                )}
              />
              <Text
                numberOfLines={1}
                className={cn('text-[13px] tabular-nums', current ? 'font-bold' : 'text-muted-foreground')}>
                {t('feed.milestoneStop', { days: stop })}
              </Text>
            </View>
          );
        })}
      </View>
      <Text className="text-muted-foreground text-sm">{t('feed.nextMilestone', { days: nextMilestone(days) })}</Text>
    </View>
  );
}
