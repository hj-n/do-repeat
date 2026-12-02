import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Toggle } from '@/components/ui/toggle';
import { cn } from '@/lib/utils';

import type { PopularFilter } from './use-people';

/**
 * 둘러보기 분류: 알약(배경) 없이 글자만. 고른 분류는 검정, 나머지는 회색이고,
 * 아래 가는 밑줄이 고른 글자로 미끄러져 가요. 옆으로 넘겨 볼 수 있어요.
 */
export function CategoryFilter({
  filters,
  value,
  onChange,
}: {
  filters: PopularFilter[];
  value: PopularFilter;
  onChange: (filter: PopularFilter) => void;
}) {
  const { t } = useTranslation();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // 글자마다 위치와 너비 (밑줄을 옮길 자리)
  const spots = useRef<Partial<Record<PopularFilter, { x: number; width: number }>>>({});
  const [lineX] = useState(() => new Animated.Value(0));
  const [lineWidth] = useState(() => new Animated.Value(0));

  const moveLine = (spot: { x: number; width: number }, animate: boolean) => {
    if (!animate) {
      lineX.setValue(spot.x);
      lineWidth.setValue(spot.width);
      return;
    }
    const easing = Easing.out(Easing.cubic);
    Animated.parallel([
      Animated.timing(lineX, { toValue: spot.x, duration: 220, easing, useNativeDriver: false }),
      Animated.timing(lineWidth, { toValue: spot.width, duration: 220, easing, useNativeDriver: false }),
    ]).start();
  };

  useEffect(() => {
    const spot = spots.current[value];
    if (!spot) return;
    moveLine(spot, true);
    // 고른 글자가 화면 밖이면 보이게 넘겨줘요
    scroll.current?.scrollTo({ x: Math.max(0, spot.x - 48), animated: true });
    // moveLine은 Animated 값만 움직여서 의존성에서 빼요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-6"
      contentContainerClassName="px-6">
      <View className="flex-row gap-5 pb-2">
        {filters.map((id) => {
          const selected = id === value;
          const label = id === 'all' ? t('feed.popularAll') : t(`categories.${id}`);
          return (
            <View
              key={id}
              onLayout={(e) => {
                const { x, width } = e.nativeEvent.layout;
                spots.current[id] = { x, width };
                if (id === value) moveLine({ x, width }, false);
              }}>
              <Toggle
                pressed={selected}
                onPressedChange={() => onChange(id)}
                aria-label={label}
                className="h-auto min-w-0 rounded-none bg-transparent px-0 py-1 hover:bg-transparent active:bg-transparent">
                <Text className={cn('text-[15px]', selected ? 'text-foreground font-semibold' : 'text-muted-foreground font-medium')}>
                  {label}
                </Text>
              </Toggle>
            </View>
          );
        })}
        {/* 고른 글자 아래 가는 밑줄 */}
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', bottom: 0, left: 0, height: 2, width: lineWidth, transform: [{ translateX: lineX }] }}>
          <View className="bg-foreground flex-1 rounded-full" />
        </Animated.View>
      </View>
    </ScrollView>
  );
}
