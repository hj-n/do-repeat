import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { habitTitle } from '@/lib/habits';
import { MapPin } from '@/lib/icons';
import type { CheckInPost } from '@/lib/posts';

/** 3칸씩 나눠요 (FlatList 한 줄 = 사진 3장) */
export function toGridRows(posts: CheckInPost[]): CheckInPost[][] {
  const rows: CheckInPost[][] = [];
  for (let i = 0; i < posts.length; i += 3) rows.push(posts.slice(i, i + 3));
  return rows;
}

/**
 * 프로필 사진 격자 한 줄. 사진이 없는 위치 인증은 회색 칸에 반복 이름.
 * 누르면 그 게시물로 가요. 화면 끝까지 꽉 차게 (좌우 여백을 넘어서).
 */
export function PhotoGridRow({ row }: { row: CheckInPost[] }) {
  const { t } = useTranslation();
  return (
    <View className="-mx-6 flex-row gap-0.5">
      {[0, 1, 2].map((i) => {
        const post = row[i];
        if (!post) return <View key={i} className="aspect-square flex-1" />;
        const habit = habitTitle(post.habit, t);
        return (
          <Pressable
            key={post.id}
            accessibilityRole="link"
            accessibilityLabel={habit}
            onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}
            className="bg-muted aspect-square flex-1 items-center justify-center overflow-hidden">
            {post.photo ? (
              <Image source={post.photo} className="size-full" resizeMode="cover" accessibilityIgnoresInvertColors />
            ) : (
              <View className="items-center gap-1 px-2">
                <Icon as={MapPin} className="text-muted-foreground size-4" />
                <Text className="text-muted-foreground text-center text-xs" numberOfLines={2}>
                  {habit}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
