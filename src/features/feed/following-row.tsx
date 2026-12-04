import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { CheckInBadge } from '@/features/social/check-in-badge';
import { FollowButton } from '@/features/social/follow-button';
import { UserAvatar } from '@/features/social/user-avatar';
import { timeAgo } from '@/lib/dates';
import { habitTitle } from '@/lib/habits';
import { Heart, MessageCircle } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { useFollowStatus } from '@/store/app-store';

import { checkInCaption } from './post-card';
import type { FollowingRow as Row } from './use-people';
import { useComments, useLike } from './use-reactions';

/**
 * 피드 요약의 사람 한 줄: 동그라미 · 이름 · 언제 / 가장 최근 활동 / 다른 반복 / 반응, 오른쪽에 사진.
 * 팔로우하지 않은 사람은 사진 대신 [팔로우] 버튼 (인스타그램 추천처럼).
 * 오늘 아직 안 한 사람은 흐리게. 줄을 누르면 그 게시물(좋아요·댓글), 동그라미는 프로필.
 */
export function FollowingRow({ row }: { row: Row }) {
  const { t, i18n } = useTranslation();
  const { latest, author } = row;
  const status = useFollowStatus(author.id);
  const showFollow = !author.isMe && !!row.person && status !== 'following';
  const like = useLike(latest.id);
  const commentCount = useComments(latest.id).length;
  const habit = habitTitle(latest.habit, t);
  const caption = latest.kind === 'checkIn' ? checkInCaption(latest, habit, t) : t('feed.milestone', { habit, days: latest.days });
  const others = row.others.map((o) => t('feed.otherHabit', { habit: habitTitle(o.habit, t), days: o.days })).join(' · ');
  const openProfile = () =>
    author.isMe ? router.navigate('/profile') : router.push({ pathname: '/user/[id]', params: { id: author.id } });

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${author.displayName}, ${caption}`}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: latest.id } })}
      className="flex-row items-start gap-3 py-3">
      <Pressable accessibilityRole="link" accessibilityLabel={author.displayName} onPress={openProfile} hitSlop={4}>
        <UserAvatar name={author.displayName} uri={author.avatarUri} className="size-10" />
      </Pressable>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-1.5">
          <Text className="shrink text-[15px] font-semibold" numberOfLines={1}>
            {author.displayName}
          </Text>
          <CheckInBadge authorId={author.id} isMe={author.isMe} compact />
          {author.isMe ? <Text className="text-muted-foreground text-[13px]">{t('feed.me')}</Text> : null}
          <Text className="text-muted-foreground text-[13px]">{timeAgo(latest.at, t, i18n.language)}</Text>
        </View>
        <Text className={cn('text-[15px]', !row.doneToday && 'text-muted-foreground')} numberOfLines={1}>
          {caption}
        </Text>
        {others ? (
          <Text className="text-muted-foreground text-[13px]" numberOfLines={1}>
            {others}
          </Text>
        ) : null}
        {like.count > 0 || commentCount > 0 ? (
          <View className="flex-row items-center gap-3 pt-1">
            {like.count > 0 ? (
              <View className="flex-row items-center gap-1">
                <Icon as={Heart} className="text-muted-foreground size-3.5" />
                <Text className="text-muted-foreground text-xs tabular-nums">{like.count}</Text>
              </View>
            ) : null}
            {commentCount > 0 ? (
              <View className="flex-row items-center gap-1">
                <Icon as={MessageCircle} className="text-muted-foreground size-3.5" />
                <Text className="text-muted-foreground text-xs tabular-nums">{commentCount}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {showFollow && row.person ? (
        <View className="self-center">
          <FollowButton person={row.person} quiet />
        </View>
      ) : latest.kind === 'checkIn' && latest.photo ? (
        <Image
          source={latest.photo}
          className={cn('size-12 rounded-md', !row.doneToday && 'opacity-50')}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </Pressable>
  );
}
