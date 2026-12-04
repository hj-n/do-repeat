import { Image } from 'react-native';

import { defaultCover, photoSource } from '@/data/sample-photos';
import { habitCategory } from '@/lib/categories';
import { cn } from '@/lib/utils';

/** 반복의 대표 사진 주소: 고른 사진, 없으면 분류의 기본 그림 */
export function coverOf(habit: { cover?: string } & Parameters<typeof habitCategory>[0]): string {
  return habit.cover ?? defaultCover(habitCategory(habit));
}

/** 대표 사진 동그란 네모 (홈, 프로필 목록, 시작 화면) */
export function HabitCover({ uri, className }: { uri: string; className?: string }) {
  return (
    <Image
      source={photoSource(uri)}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
      className={cn('bg-muted size-12 rounded-xl', className)}
    />
  );
}
