import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * 처음 그려질 때 옆에서 살짝 밀려 들어와요 (from: -1 왼쪽에서, 1 오른쪽에서).
 * 알약 스위치로 화면을 바꿀 때 써요. key를 바꾸면 다시 들어와요.
 */
export function SlideIn({ from, children }: { from: -1 | 1; children: ReactNode }) {
  const [x] = useState(() => new Animated.Value(from * 28));
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.parallel([
      Animated.timing(x, { toValue: 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: false }),
    ]).start();
  }, [x, opacity]);
  return <Animated.View style={{ opacity, transform: [{ translateX: x }] }}>{children}</Animated.View>;
}
