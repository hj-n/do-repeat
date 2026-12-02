import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, View, type LayoutChangeEvent } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { GripVertical } from '@/lib/icons';
import { cn } from '@/lib/utils';

type DragHandlers = {
  onDragStart: () => void;
  /** 손가락이 처음 자리에서 움직인 거리 */
  onDragMove: (dy: number) => void;
  onDragEnd: () => void;
};

type DraggableRowProps = DragHandlers & {
  /** 위에 구분선 */
  separator?: boolean;
  /** 끄는 중인 줄 */
  active: boolean;
  /** 어느 줄이든 끄는 중 */
  dragging: boolean;
  /** 다른 줄이 지나가면 비켜주는 거리 (위로 -, 아래로 +) */
  shift: number;
  onLayout: (e: LayoutChangeEvent) => void;
  /** 손잡이 읽어주기 이름과, 위·아래로 옮기는 읽어주기 동작 */
  handleLabel: string;
  accessibilityActions: { name: string; label: string }[];
  onAccessibilityAction: (name: string) => void;
  children: ReactNode;
};

/**
 * 맨 앞의 점 여섯 개(손잡이)를 잡고 위아래로 끌어 순서를 바꾸는 줄.
 * 끄는 줄은 손가락을 따라가고, 지나가는 줄은 부드럽게 비켜줘요. 놓으면 부모가 순서를 저장해요.
 */
export function DraggableRow({
  separator,
  active,
  dragging,
  shift,
  onLayout,
  handleLabel,
  accessibilityActions,
  onAccessibilityAction,
  children,
  ...handlers
}: DraggableRowProps) {
  const [dragY] = useState(() => new Animated.Value(0));
  const [shiftY] = useState(() => new Animated.Value(0));
  // 손잡이의 끌기 처리는 한 번만 만들고, 최신 핸들러는 ref로 넘겨줘요
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  // 끄는 동안은 부드럽게 비키고, 놓는 순간엔 새 순서로 바로 (그리기 전에 맞춰서 깜빡임 없이)
  useLayoutEffect(() => {
    if (dragging) Animated.timing(shiftY, { toValue: shift, duration: 160, useNativeDriver: false }).start();
    else shiftY.setValue(shift);
  }, [dragging, shift, shiftY]);
  useLayoutEffect(() => {
    if (!active) dragY.setValue(0);
  }, [active, dragY]);

  // ref는 손가락 이벤트 안에서만 읽어요 (그리는 중엔 안 읽음). 컴파일러 규칙이 이 패턴을 구분하지 못해 이 줄만 꺼요
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        dragY.setValue(0);
        latest.current.onDragStart();
      },
      onPanResponderMove: (_, g) => {
        dragY.setValue(g.dy);
        latest.current.onDragMove(g.dy);
      },
      onPanResponderRelease: () => latest.current.onDragEnd(),
      onPanResponderTerminate: () => latest.current.onDragEnd(),
    }),
  );

  return (
    <Animated.View onLayout={onLayout} style={{ transform: [{ translateY: active ? dragY : shiftY }], zIndex: active ? 10 : 0 }}>
      {separator ? <Separator /> : null}
      {/* 끄는 줄은 흰 바탕에 옅은 그림자로 살짝 떠 보여요 */}
      <View className={cn('bg-background flex-row items-center gap-2 py-3', active && 'rounded-md shadow-lg shadow-black/10')}>
        {/* 손잡이: 점 여섯 개 */}
        <View
          {...responder.panHandlers}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={handleLabel}
          accessibilityActions={accessibilityActions}
          onAccessibilityAction={(e) => onAccessibilityAction(e.nativeEvent.actionName)}
          hitSlop={8}
          className={cn('w-5 items-center justify-center self-stretch', Platform.select({ web: 'cursor-grab select-none' }))}>
          <Icon as={GripVertical} className={cn('size-4', active ? 'text-foreground' : 'text-muted-foreground/60')} />
        </View>
        {children}
      </View>
    </Animated.View>
  );
}
