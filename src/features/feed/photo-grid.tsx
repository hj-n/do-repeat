import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { habitTitle } from '@/lib/habits';
import { MapPin } from '@/lib/icons';
import type { Post } from '@/lib/posts';

/** 3칸씩 나눠요 (FlatList 한 줄 = 3칸) */
export function toGridRows(posts: Post[]): Post[][] {
  const rows: Post[][] = [];
  for (let i = 0; i < posts.length; i += 3) rows.push(posts.slice(i, i + 3));
  return rows;
}

/**
 * 프로필 격자 한 줄 (인스타그램처럼, 화면 끝까지 꽉 차게).
 * 사진 인증은 사진, 사진 없는 위치 인증은 회색 칸에 반복 이름, 달성은 회색 칸에 "30일"과 반복 이름.
 * 누르면 그 사람의 게시물 목록이 그 칸의 게시물에서 열려요 (위아래로 계속 볼 수 있고, 뒤로 가면 격자).
 * habit(habitKey)을 주면 그 목록도 그 반복의 게시물만 보여요.
 */
export function PhotoGridRow({ row, author, habit: habitFilter }: { row: Post[]; author: string; habit?: string | null }) {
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
            accessibilityLabel={post.kind === 'milestone' ? t('feed.milestone', { habit, days: post.days }) : habit}
            onPress={() =>
              router.push({ pathname: '/posts/[author]', params: { author, start: post.id, ...(habitFilter ? { habit: habitFilter } : {}) } })
            }
            className="bg-muted aspect-square flex-1 items-center justify-center overflow-hidden">
            {post.kind === 'checkIn' && post.photo ? (
              <Image source={post.photo} className="size-full" resizeMode="cover" accessibilityIgnoresInvertColors />
            ) : post.kind === 'milestone' ? (
              <View className="items-center px-2">
                <Text className="text-primary text-2xl font-extrabold tabular-nums">{t('stats.loggedDays', { count: post.days })}</Text>
                <Text className="text-muted-foreground text-center text-xs" numberOfLines={1}>
                  {habit}
                </Text>
              </View>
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
