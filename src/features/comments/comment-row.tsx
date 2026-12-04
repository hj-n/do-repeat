import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { findPerson } from '@/data/sample-people';
import { useMe } from '@/features/feed/use-feed';
import { useCommentLike } from '@/features/feed/use-reactions';
import { UserAvatar } from '@/features/social/user-avatar';
import { useTheme } from '@/hooks/use-theme';
import { timeAgo } from '@/lib/dates';
import { Heart } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { useAppStore, type Comment } from '@/store/app-store';

/** 답글을 달 대상: 이름(입력칸 위에 보여요)과 아이디(답글의 답글이면 "@아이디 "를 미리 써 둬요) */
export type ReplyTarget = { name: string; username: string };

/**
 * 댓글 한 줄 (인스타그램처럼): 동그라미 | 이름, 내용, 그 아래 [시간 · 좋아요 N개 · 답글 · 삭제(내 댓글)] | 오른쪽 작은 하트.
 * 하트는 게시물 좋아요와 같은 모양이에요. 답글은 한 칸 들여 쓰고 동그라미가 작아요. 맨 앞 "@아이디"는 굵게.
 * 줄 사이는 좁게 (위아래 6px).
 */
export function CommentRow({
  comment,
  reply = false,
  onReply,
}: {
  comment: Comment;
  /** 다른 댓글에 단 답글이면 들여 써요 */
  reply?: boolean;
  onReply?: (target: ReplyTarget) => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const me = useMe();
  const like = useCommentLike(comment.id);
  const deleteComment = useAppStore((s) => s.deleteComment);
  const isMine = comment.authorId === 'me';
  const person = isMine ? undefined : findPerson(comment.authorId);
  const name = isMine ? me.displayName : (person?.displayName ?? '');
  const username = isMine ? me.username : (person?.username ?? '');
  // 맨 앞 "@아이디 "는 굵게
  const mention = comment.text.match(/^@[\w.]+/)?.[0];

  return (
    <View className={cn('flex-row gap-3 py-1.5', reply && 'pl-11')}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={name}
        onPress={() =>
          isMine ? router.navigate('/profile') : router.push({ pathname: '/user/[id]', params: { id: comment.authorId } })
        }>
        <UserAvatar
          name={name}
          uri={isMine ? me.avatarUri : person?.avatar}
          className={reply ? 'size-6' : 'size-8'}
          textClassName="text-xs"
        />
      </Pressable>
      <View className="flex-1">
        <Text className="text-sm font-semibold leading-5" numberOfLines={1}>
          {name}
        </Text>
        <Text className="text-[15px] leading-5">
          {mention ? (
            <>
              <Text className="text-[15px] font-semibold">{mention}</Text>
              {comment.text.slice(mention.length)}
            </>
          ) : (
            comment.text
          )}
        </Text>
        <View className="flex-row items-center gap-3 pt-1">
          <Text className="text-muted-foreground text-xs">{timeAgo(comment.at, t, i18n.language)}</Text>
          {like.count > 0 ? (
            <Text className="text-muted-foreground text-xs font-semibold tabular-nums">{t('post.likes', { count: like.count })}</Text>
          ) : null}
          {onReply ? (
            <Button
              variant="link"
              size="sm"
              className="h-auto px-0 py-0"
              accessibilityLabel={`${t('post.reply')}: ${name}`}
              onPress={() => onReply({ name, username })}>
              <Text className="text-muted-foreground text-xs font-semibold">{t('post.reply')}</Text>
            </Button>
          ) : null}
          {isMine ? (
            <ConfirmDelete description={comment.text} onConfirm={() => deleteComment(comment.id)}>
              <Button variant="link" size="sm" className="h-auto px-0 py-0">
                <Text className="text-muted-foreground text-xs font-semibold">{t('post.deleteComment')}</Text>
              </Button>
            </ConfirmDelete>
          ) : null}
        </View>
      </View>
      {/* 댓글 좋아요 (게시물 하트와 같은 모양, 작게) */}
      <Button
        variant="ghost"
        size="icon"
        className="-mr-2 size-8"
        accessibilityState={{ selected: like.liked }}
        accessibilityLabel={`${t('post.like')}, ${t('post.likes', { count: like.count })}`}
        onPress={like.toggle}>
        <Icon
          as={Heart}
          className={cn('size-3.5', like.liked ? 'text-destructive' : 'text-muted-foreground')}
          fill={like.liked ? theme.danger : 'none'}
        />
      </Button>
    </View>
  );
}
