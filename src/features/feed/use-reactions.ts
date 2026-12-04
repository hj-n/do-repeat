import { useMemo } from 'react';

import { sampleCommentLikeCount, sampleComments, sampleLikeCount } from '@/data/sample-people';
import { useAppStore, type Comment } from '@/store/app-store';
import { timeOf } from '@/lib/dates';

import { useSampleActivity } from './use-activity';

/** 게시물의 댓글 (예시 사용자 댓글 + 내 댓글), 오래된 순 */
export function useComments(postId: string): Comment[] {
  const mine = useAppStore((s) => s.comments);
  const activity = useSampleActivity();
  return useMemo(
    () =>
      [
        ...sampleComments().filter((c) => c.postId === postId),
        ...activity.comments.filter((c) => c.postId === postId),
        ...mine.filter((c) => c.postId === postId),
      ].sort((a, b) => timeOf(a.at) - timeOf(b.at)),
    [mine, activity, postId],
  );
}

/** 댓글 좋아요: 예시 사람들이 누른 수 + 내 것 */
export function useCommentLike(commentId: string): { liked: boolean; count: number; toggle: () => void } {
  const liked = useAppStore((s) => s.commentLikes.includes(commentId));
  const toggleCommentLike = useAppStore((s) => s.toggleCommentLike);
  return {
    liked,
    count: sampleCommentLikeCount(commentId) + (liked ? 1 : 0),
    toggle: () => toggleCommentLike(commentId),
  };
}

/** 좋아요 수와 내가 눌렀는지 */
export function useLike(postId: string): { liked: boolean; count: number; toggle: () => void } {
  const liked = useAppStore((s) => s.likes.includes(postId));
  const toggleLike = useAppStore((s) => s.toggleLike);
  const activity = useSampleActivity();
  // 내 게시물은 예시 사람들이 누른 좋아요 수
  const others = postId.startsWith('c-') ? activity.likes.filter((l) => l.postId === postId).length : sampleLikeCount(postId);
  return {
    liked,
    count: others + (liked ? 1 : 0),
    toggle: () => toggleLike(postId),
  };
}
