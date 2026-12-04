import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { SafeAreaView } from '@/components/safe-area-view';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { CommentRow, type ReplyTarget } from '@/features/comments/comment-row';
import { PostCard } from '@/features/feed/post-card';
import { usePost } from '@/features/feed/use-feed';
import { useComments } from '@/features/feed/use-reactions';
import { COMMENT_MAX, useAppStore, type Comment } from '@/store/app-store';

/** 댓글 목록 한 줄: 댓글 아래에 그 답글들이 (둘 다 오래된 순) 이어져요 */
type Row = { comment: Comment; reply: boolean };

function threads(comments: Comment[]): Row[] {
  const ids = new Set(comments.map((c) => c.id));
  // 원래 댓글이 없는 답글은 그냥 댓글처럼
  const tops = comments.filter((c) => !c.parentId || !ids.has(c.parentId));
  return tops.flatMap((c) => [
    { comment: c, reply: false },
    ...comments.filter((r) => r.parentId === c.id).map((r) => ({ comment: r, reply: true })),
  ]);
}

/**
 * 게시물 하나와 댓글. 아래 입력칸에서 댓글을 남겨요.
 * 댓글마다 [답글]을 누르면 입력칸 위에 "이름에게 답글 · 취소"가 뜨고, 보내면 그 댓글 아래 들여 쓴 답글로 달려요.
 * 답글은 한 단계만: 답글에 답글을 달면 같은 댓글 아래에 "@아이디 "를 붙여 달아요.
 */
export default function PostScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  const comments = useComments(id ?? '');
  const rows = useMemo(() => threads(comments), [comments]);
  const addComment = useAppStore((s) => s.addComment);
  const [text, setText] = useState('');
  // 답글을 다는 중이면: 어느 댓글 아래에, 누구에게
  const [replyTo, setReplyTo] = useState<{ parentId: string; name: string } | null>(null);
  const input = useRef<unknown>(null);
  const canSend = !!post && text.trim().length > 0;

  const send = () => {
    if (!post || !canSend) return;
    addComment(post.id, text, replyTo?.parentId);
    setText('');
    setReplyTo(null);
  };
  const startReply = (comment: Comment, target: ReplyTarget) => {
    setReplyTo({ parentId: comment.parentId ?? comment.id, name: target.name });
    // 답글에 답글이면 누구에게 하는 말인지 "@아이디 "를 미리 써 둬요
    setText(comment.parentId && target.username ? `@${target.username} ` : '');
    (input.current as { focus?: () => void } | null)?.focus?.();
  };
  const cancelReply = () => {
    setReplyTo(null);
    setText('');
  };

  return (
    <SafeAreaView className="bg-background flex-1">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          data={post ? rows : []}
          keyExtractor={(row) => row.comment.id}
          contentContainerClassName="px-6 pb-6 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View className="w-full max-w-[480px] self-center">
              <CommentRow comment={item.comment} reply={item.reply} onReply={(target) => startReply(item.comment, target)} />
            </View>
          )}
          ListHeaderComponent={
            <View className="mb-2 w-full max-w-[480px] gap-4 self-center">
              <TopBar title={t('post.title')} fallback="/feed" />
              {post ? (
                <>
                  <PostCard post={post} linkComments={false} />
                  <Text variant="muted" className="font-medium">
                    {t('post.commentsTitle')}
                  </Text>
                </>
              ) : (
                <EmptyState body={t('post.notFound')} />
              )}
            </View>
          }
          ListEmptyComponent={
            post ? (
              <View className="w-full max-w-[480px] self-center">
                <Text className="text-muted-foreground">{t('post.noComments')}</Text>
              </View>
            ) : undefined
          }
        />

        {post ? (
          <View className="border-border bg-background border-t px-4 py-2">
            {replyTo ? (
              // 누구에게 답글을 다는지 + 취소
              <View className="w-full max-w-[480px] flex-row items-center self-center px-1 pb-1">
                <Text className="text-muted-foreground flex-1 text-xs" numberOfLines={1}>
                  {t('post.replyingTo', { name: replyTo.name })}
                </Text>
                <Button variant="link" size="sm" className="h-auto px-0 py-0" onPress={cancelReply}>
                  <Text className="text-muted-foreground text-xs font-semibold">{t('common.cancel')}</Text>
                </Button>
              </View>
            ) : null}
            <View className="w-full max-w-[480px] flex-row items-center gap-2 self-center">
              <Input
                ref={(node: unknown) => {
                  input.current = node;
                }}
                value={text}
                onChangeText={setText}
                placeholder={replyTo ? t('post.replyPlaceholder') : t('post.commentPlaceholder')}
                accessibilityLabel={replyTo ? t('post.replyPlaceholder') : t('post.commentPlaceholder')}
                maxLength={COMMENT_MAX}
                returnKeyType="send"
                onSubmitEditing={send}
                className="flex-1 rounded-full"
              />
              <Button variant="link" disabled={!canSend} onPress={send} className="px-2">
                <Text>{t('post.send')}</Text>
              </Button>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
