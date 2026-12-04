import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { findPerson } from '@/data/sample-people';
import { CheckInBadge } from '@/features/social/check-in-badge';
import { FollowButton } from '@/features/social/follow-button';
import { UserAvatar } from '@/features/social/user-avatar';
import { useTheme } from '@/hooks/use-theme';
import { timeAgo } from '@/lib/dates';
import { habitTitle } from '@/lib/habits';
import { formatAnswer } from '@/lib/questions';
import { Heart, Lock, MapPin, MessageCircle, Share } from '@/lib/icons';
import type { CheckInPost, Post } from '@/lib/posts';
import { cn } from '@/lib/utils';
import { useFollowStatus } from '@/store/app-store';

import { MilestoneTrack } from './milestone-track';
import { useComments, useLike } from './use-reactions';

/** "운동 · 22일 연속". 끊겼다 다시 시작한 날은 1 대신 쌓인 횟수 "운동 · 48번째", 처음이면 "첫 인증" */
export function checkInCaption(post: CheckInPost, habit: string, t: TFunction): string {
  if (post.total <= 1) return t('feed.firstCaption', { habit });
  if (post.days >= 2) return t('feed.streakCaption', { habit, days: post.days });
  return t('feed.restartCaption', { habit, count: post.total });
}

/** 피드 게시물 한 개 (상자 없이): 누가 · 무엇 · N일 연속 · 한마디 · 좋아요/댓글 */
export function PostCard({ post, linkComments = true, showFollow = false }: { post: Post; linkComments?: boolean; showFollow?: boolean }) {
  const { t, i18n } = useTranslation();
  const habit = habitTitle(post.habit, t);
  const status = useFollowStatus(post.author.id);
  // 둘러보기: 아직 팔로우하지 않은 사람에게만 팔로우 버튼
  const person = showFollow && !post.author.isMe && status !== 'following' ? findPerson(post.author.id) : undefined;
  const openAuthor = () =>
    post.author.isMe
      ? router.navigate('/profile')
      : router.push({ pathname: '/user/[id]', params: { id: post.author.id } });

  return (
    <View className="gap-2.5 py-1">
      <View className="flex-row items-center gap-2">
      <Pressable accessibilityRole="link" onPress={openAuthor} className="flex-1 flex-row items-center gap-2">
        <UserAvatar name={post.author.displayName} uri={post.author.avatarUri} className="size-8" textClassName="text-xs" />
        <Text className="shrink text-sm font-semibold" numberOfLines={1}>
          {post.author.displayName}
        </Text>
        <CheckInBadge authorId={post.author.id} isMe={post.author.isMe} compact />
        <Text className="text-muted-foreground text-xs">{timeAgo(post.at, t, i18n.language)}</Text>
        {post.author.isMe && post.visibility === 'private' ? (
          <View accessible accessibilityLabel={t('feed.onlyMe')}>
            <Icon as={Lock} className="text-muted-foreground size-3.5" />
          </View>
        ) : null}
      </Pressable>
      {/* 둘러보기: 모르는 사람 게시물에서 바로 팔로우 */}
      {person ? <FollowButton person={person} quiet /> : null}
      </View>

      {post.kind === 'milestone' ? (
        // 달성: "운동 30일 연속" + 7 · 30 · 50 · 100일 선 위의 지금 위치 + 다음 목표
        <View className="gap-4">
          <Text className="text-[15px] font-semibold">{t('feed.milestone', { habit, days: post.days })}</Text>
          <MilestoneTrack days={post.days} />
        </View>
      ) : (
        <>
          {/* 순서: 운동 · N일 연속 (위치 인증) → 사진 → 한마디 → 내 답. 장소 이름은 나만 알아요 */}
          <View className="gap-1">
            <Text className="text-[15px] font-semibold">{checkInCaption(post, habit, t)}</Text>
            {post.method === 'location' ? (
              <View className="flex-row items-center gap-1">
                <Icon as={MapPin} className="text-muted-foreground size-3.5" />
                <Text className="text-muted-foreground text-sm">{t('feed.verifiedByLocation')}</Text>
              </View>
            ) : null}
          </View>
          {post.photo ? (
            <Image
              source={post.photo}
              // fixed square: a bundled image's own size would otherwise win over aspect-ratio
              className="size-52 rounded-lg"
              resizeMode="cover"
              accessibilityLabel={t('method.photo')}
            />
          ) : null}
          <View className="gap-1">
            {post.note ? <Text>{post.note}</Text> : null}
            {post.author.isMe && post.answers?.length ? (
              <View className="mt-1 gap-0.5" accessibilityLabel={t('answers.onlyMe')}>
                {post.answers.map((a) => (
                  <View key={a.id} className="flex-row gap-2">
                    <Text className="text-muted-foreground flex-1 text-sm">{a.text}</Text>
                    <Text className="text-sm font-semibold">{formatAnswer(a, a.value, t)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </>
      )}

      <Reactions postId={post.id} linkComments={linkComments} canShare={post.author.isMe} />
    </View>
  );
}

/** 좋아요 / 댓글 / (내 게시물이면) 공유 */
function Reactions({ postId, linkComments, canShare }: { postId: string; linkComments: boolean; canShare: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const like = useLike(postId);
  const commentCount = useComments(postId).length;

  return (
    <View className="-ml-2 flex-row">
      <Button
        variant="ghost"
        size="sm"
        accessibilityState={{ selected: like.liked }}
        accessibilityLabel={`${t('post.like')}, ${t('post.likes', { count: like.count })}`}
        onPress={like.toggle}>
        <Icon
          as={Heart}
          className={cn('size-5', like.liked ? 'text-destructive' : 'text-muted-foreground')}
          // the icon's color prop only paints the outline; fill it with the same red
          fill={like.liked ? theme.danger : 'none'}
        />
        {like.count > 0 ? (
          <Text className={cn('tabular-nums', like.liked ? 'text-destructive' : 'text-muted-foreground')}>{like.count}</Text>
        ) : null}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        accessibilityLabel={t('post.comments', { count: commentCount })}
        disabled={!linkComments}
        className={cn(!linkComments && 'opacity-100')}
        onPress={() => router.push({ pathname: '/post/[id]', params: { id: postId } })}>
        <Icon as={MessageCircle} className="text-muted-foreground size-5" />
        {commentCount > 0 ? <Text className="text-muted-foreground tabular-nums">{commentCount}</Text> : null}
      </Button>
      {canShare ? (
        <Button
          variant="ghost"
          size="sm"
          accessibilityLabel={t('post.share')}
          onPress={() => router.push({ pathname: '/share/[id]', params: { id: postId } })}>
          <Icon as={Share} className="text-muted-foreground size-5" />
        </Button>
      ) : null}
    </View>
  );
}
