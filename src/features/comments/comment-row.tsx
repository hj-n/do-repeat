import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { findPerson } from '@/data/sample-people';
import { useMe } from '@/features/feed/use-feed';
import { UserAvatar } from '@/features/social/user-avatar';
import { timeAgo } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useAppStore, type Comment } from '@/store/app-store';

/** 답글을 달 대상: 이름(입력칸 위에 보여요)과 아이디(답글의 답글이면 "@아이디 "를 미리 써 둬요) */
export type ReplyTarget = { name: string; username: string };

/**
 * 댓글 한 줄 (인스타그램처럼): 동그라미 | 이름, 내용, 그 아래 [시간 · 답글 · 삭제(내 댓글)].
 * 답글은 한 칸 들여 쓰고 동그라미가 작아요. 맨 앞 "@아이디"는 굵게.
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
  const me = useMe();
  const deleteComment = useAppStore((s) => s.deleteComment);
  const isMine = comment.authorId === 'me';
  const person = isMine ? undefined : findPerson(comment.authorId);
  const name = isMine ? me.displayName : (person?.displayName ?? '');
  const username = isMine ? me.username : (person?.username ?? '');
  // 맨 앞 "@아이디 "는 굵게
  const mention = comment.text.match(/^@[\w.]+/)?.[0];

  return (
    <View className={cn('flex-row gap-3 py-2', reply && 'pl-11')}>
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
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold" numberOfLines={1}>
          {name}
        </Text>
        <Text className="text-[15px]">
          {mention ? (
            <>
              <Text className="text-[15px] font-semibold">{mention}</Text>
              {comment.text.slice(mention.length)}
            </>
          ) : (
            comment.text
          )}
        </Text>
        <View className="flex-row items-center gap-4 pt-0.5">
          <Text className="text-muted-foreground text-xs">{timeAgo(comment.at, t, i18n.language)}</Text>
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
    </View>
  );
}
