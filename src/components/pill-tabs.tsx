import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View, type LayoutChangeEvent } from 'react-native';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type PillTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: { value: T; label: string }[];
  /** 작게: 화면 오른쪽 위 같은 좁은 자리 (높이 32, 칸마다 56) */
  compact?: boolean;
};

/** 회색 바탕 안쪽 여백 (p-1, 작게는 p-0.5) */
const INSET = 4;
const INSET_COMPACT = 2;

/**
 * shadcn Tabs를 알약 모양 스위치로: 회색 바탕 위 흰 알약이 고른 쪽으로 옆으로 미끄러져요 (색 없이).
 * 누르거나, 흰 알약을 잡고 옆으로 밀어도 바뀌어요 (iOS 스위치처럼). 칸 너비는 같게 나눠요.
 */
export function PillTabs<T extends string>({ value, onValueChange, options, compact = false }: PillTabsProps<T>) {
  const inset = compact ? INSET_COMPACT : INSET;
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const [segment, setSegment] = useState(0);
  const [thumbX] = useState(() => new Animated.Value(0));

  // 고른 칸으로 흰 알약이 미끄러져 가요
  useEffect(() => {
    Animated.spring(thumbX, { toValue: index * segment, useNativeDriver: false, speed: 20, bounciness: 4 }).start();
  }, [index, segment, thumbX]);

  // 옆으로 밀기: 알약이 손가락을 따라오고, 놓으면 가까운 칸으로
  const latest = useRef({ index, segment, options, onValueChange });
  useEffect(() => {
    latest.current = { index, segment, options, onValueChange };
  });
  // ref는 손가락 이벤트 안에서만 읽어요 (그리는 중엔 안 읽음). 컴파일러 규칙이 이 패턴을 구분하지 못해 이 줄만 꺼요
  // eslint-disable-next-line react-hooks/refs
  const [swipe] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const { index: i, segment: w, options: o } = latest.current;
        thumbX.setValue(Math.min(Math.max(i * w + g.dx, 0), (o.length - 1) * w));
      },
      onPanResponderRelease: (_, g) => {
        const { index: i, segment: w, options: o, onValueChange: change } = latest.current;
        const next = w > 0 ? Math.round(Math.min(Math.max(i * w + g.dx, 0), (o.length - 1) * w) / w) : i;
        if (next !== i) change(o[next].value);
        else Animated.spring(thumbX, { toValue: i * w, useNativeDriver: false, speed: 20, bounciness: 4 }).start();
      },
      onPanResponderTerminate: () => {
        const { index: i, segment: w } = latest.current;
        Animated.spring(thumbX, { toValue: i * w, useNativeDriver: false }).start();
      },
    }),
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width - inset * 2;
    const next = width / Math.max(1, options.length);
    if (next !== segment) {
      setSegment(next);
      thumbX.setValue(index * next);
    }
  };

  return (
    // 웹에서 밀 때 글자가 선택되면 밀기가 끊겨서 선택을 막아요
    <View onLayout={onLayout} className={Platform.select({ web: 'select-none' })}>
      <Tabs value={value} onValueChange={(v) => onValueChange(v as T)}>
        <TabsList
          className={cn(
            'rounded-full native:mr-0',
            compact ? 'h-8 p-0.5' : 'h-10 w-full p-1 web:w-full',
          )}
          style={compact ? { width: options.length * 56 + inset * 2 } : undefined}>
          {/* 흰 알약 (칸 뒤에 깔려 옆으로 움직여요) */}
          {segment > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={{ position: 'absolute', top: inset, bottom: inset, left: inset, width: segment, transform: [{ translateX: thumbX }] }}>
              <View className="bg-background dark:bg-input flex-1 rounded-full shadow-sm shadow-black/10" />
            </Animated.View>
          ) : null}
          {options.map((option) => (
            <TabsTrigger
              key={option.value}
              value={option.value}
              className="h-full flex-1 rounded-full border-transparent bg-transparent shadow-none dark:border-transparent dark:bg-transparent">
              <Text
                className={cn(
                  compact ? 'text-xs' : 'text-sm',
                  option.value === value ? 'text-foreground font-semibold' : 'text-muted-foreground font-medium',
                )}>
                {option.label}
              </Text>
            </TabsTrigger>
          ))}
          {/* 흰 알약 위의 투명한 손잡이: 잡고 밀면 알약이 따라와요 (화면 읽기는 위 칸 버튼을 써요) */}
          {segment > 0 ? (
            <Animated.View
              {...swipe.panHandlers}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              style={{ position: 'absolute', top: inset, bottom: inset, left: inset, width: segment, transform: [{ translateX: thumbX }], zIndex: 2 }}
            />
          ) : null}
        </TabsList>
      </Tabs>
    </View>
  );
}
