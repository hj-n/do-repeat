import { useMemo } from 'react';

import { sampleActivity } from '@/data/sample-activity';
import { findPerson, type Person, type SampleComment } from '@/data/sample-people';
import { useAppStore } from '@/store/app-store';
import { newestFirst, timeOf } from '@/lib/dates';

/** 게시물 하나에 모인 반응 (좋아요와 댓글을 한 알림으로 합쳐요) */
export type ActivityGroup = {
  postId: string;
  /** 반응한 사람, 가장 최근에 반응한 사람부터 (같은 사람은 한 번) */
  people: Person[];
  likeCount: number;
  comments: { person: Person; text: string; at: string }[];
  /** 가장 최근 반응 시각 */
  latestAt: string;
};

/** 내 게시물에 다른 사람이 남긴 좋아요·댓글 (지금은 예시 사람들: 나를 팔로우하거나 내가 팔로우하는 사람) */
export function useSampleActivity(): { likes: ReturnType<typeof sampleActivity>['likes']; comments: SampleComment[] } {
  const checkIns = useAppStore((s) => s.checkIns);
  const followers = useAppStore((s) => s.social.followers);
  const following = useAppStore((s) => s.social.following);
  return useMemo(() => sampleActivity(checkIns, [...new Set([...followers, ...following])]), [checkIns, followers, following]);
}

/** 알림 화면 목록: 게시물마다 한 줄, 가장 최근 반응이 있는 게시물부터 */
export function useActivity(): ActivityGroup[] {
  const { likes, comments } = useSampleActivity();
  return useMemo(() => {
    type Reaction = { postId: string; person: Person; at: string; text?: string };
    const reactions: Reaction[] = [];
    for (const like of likes) {
      const person = findPerson(like.personId);
      if (person) reactions.push({ postId: like.postId, person, at: like.at });
    }
    for (const comment of comments) {
      const person = findPerson(comment.authorId);
      if (person) reactions.push({ postId: comment.postId, person, at: comment.at, text: comment.text });
    }
    reactions.sort(newestFirst);

    const groups = new Map<string, ActivityGroup>();
    for (const r of reactions) {
      let group = groups.get(r.postId);
      if (!group) {
        group = { postId: r.postId, people: [], likeCount: 0, comments: [], latestAt: r.at };
        groups.set(r.postId, group);
      }
      if (!group.people.some((p) => p.id === r.person.id)) group.people.push(r.person);
      if (r.text === undefined) group.likeCount += 1;
      else group.comments.push({ person: r.person, text: r.text, at: r.at });
    }
    // 반응이 최근인 게시물부터 (Map은 처음 넣은 순서 = 가장 최근 반응 순)
    return [...groups.values()];
  }, [likes, comments]);
}

/** 안 본 알림이 있나 (피드 위 하트의 점) */
export function useHasNewActivity(): boolean {
  const groups = useActivity();
  const seenAt = useAppStore((s) => s.activitySeenAt);
  return groups.length > 0 && (!seenAt || timeOf(groups[0].latestAt) > timeOf(seenAt));
}
