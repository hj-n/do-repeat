import { useMemo } from 'react';

import { sampleActivity } from '@/data/sample-activity';
import { findPerson, type Person, type SampleComment } from '@/data/sample-people';
import { useAppStore } from '@/store/app-store';

export type ActivityItem =
  | { kind: 'like'; id: string; postId: string; person: Person; at: string }
  | { kind: 'comment'; id: string; postId: string; person: Person; at: string; text: string };

/** 내 게시물에 다른 사람이 남긴 좋아요·댓글 (지금은 예시 사람들: 나를 팔로우하거나 내가 팔로우하는 사람) */
export function useSampleActivity(): { likes: ReturnType<typeof sampleActivity>['likes']; comments: SampleComment[] } {
  const checkIns = useAppStore((s) => s.checkIns);
  const followers = useAppStore((s) => s.social.followers);
  const following = useAppStore((s) => s.social.following);
  return useMemo(() => sampleActivity(checkIns, [...new Set([...followers, ...following])]), [checkIns, followers, following]);
}

/** 알림 화면 목록: 최신 순 */
export function useActivity(): ActivityItem[] {
  const { likes, comments } = useSampleActivity();
  return useMemo(() => {
    const items: ActivityItem[] = [];
    for (const like of likes) {
      const person = findPerson(like.personId);
      if (person) items.push({ kind: 'like', id: `l-${like.postId}-${like.personId}`, postId: like.postId, person, at: like.at });
    }
    for (const comment of comments) {
      const person = findPerson(comment.authorId);
      if (person) items.push({ kind: 'comment', id: comment.id, postId: comment.postId, person, at: comment.at, text: comment.text });
    }
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [likes, comments]);
}

/** 안 본 알림이 있나 (피드 위 하트의 점) */
export function useHasNewActivity(): boolean {
  const items = useActivity();
  const seenAt = useAppStore((s) => s.activitySeenAt);
  return items.length > 0 && (!seenAt || items[0].at > seenAt);
}
