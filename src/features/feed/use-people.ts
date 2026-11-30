import { useMemo } from 'react';

import { sampleComments, sampleLikeCount, SAMPLE_PEOPLE, type Person } from '@/data/sample-people';
import { habitCategory, type CategoryId } from '@/lib/categories';
import type { Post, PostAuthor } from '@/lib/posts';
import { toDateKey } from '@/lib/streak';
import { useAppStore } from '@/store/app-store';

import { useSampleActivity } from './use-activity';
import { useMe, useMyPosts, visiblePostsOf } from './use-feed';

const HOUR = 60 * 60 * 1000;
/** 둘러보기에 올리는 기간 */
const POPULAR_WINDOW = 72 * HOUR;
const POPULAR_MAX = 40;

export type PopularFilter = 'all' | CategoryId;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 둘러보기: 최근 3일 동안 반응이 많은 공개 게시물 (내 것도 섞여요).
 * 점수 = 반응(좋아요 + 댓글×3) ÷ 지난 시간, 사진 있는 인증과 달성 게시물은 조금 더.
 * 날마다 바뀌는 무작위를 살짝 섞어서 매번 같은 사람만 위에 있지 않게.
 * 분류 칩은 "전체"와, 게시물이 있는 분류 (내 반복의 분류가 먼저).
 */
export function usePopularFeed(): { filters: PopularFilter[]; posts: Map<PopularFilter, Post[]> } {
  const following = useAppStore((s) => s.social.following);
  const myHabits = useAppStore((s) => s.habits);
  const likes = useAppStore((s) => s.likes);
  const mine = useMyPosts();
  const activity = useSampleActivity();

  return useMemo(
    () => rankPopular({ following, myHabits, likes, mine, activity }),
    [following, myHabits, likes, mine, activity],
  );
}

type RankInput = {
  following: string[];
  myHabits: { preset?: Post['habit']['preset']; customTitle?: string; category?: CategoryId }[];
  likes: string[];
  mine: Post[];
  activity: ReturnType<typeof useSampleActivity>;
};

/** 둘러보기 순위 (지금 시각 기준이라 훅 밖의 함수로 둬요) */
function rankPopular({ following, myHabits, likes, mine, activity }: RankInput): {
  filters: PopularFilter[];
  posts: Map<PopularFilter, Post[]>;
} {
  const now = Date.now();
  const day = toDateKey();
  const others = SAMPLE_PEOPLE.flatMap((p) => visiblePostsOf(p, following.includes(p.id)));
  const candidates = [...others, ...mine.filter((p) => p.visibility === 'public')].filter(
    (p) => now - new Date(p.at).getTime() < POPULAR_WINDOW,
  );
  const comments = sampleComments();
  const score = (p: Post) => {
    const likeCount =
      (p.author.isMe ? activity.likes.filter((l) => l.postId === p.id).length : sampleLikeCount(p.id)) +
      (likes.includes(p.id) ? 1 : 0);
    const commentCount = (p.author.isMe ? activity.comments : comments).filter((c) => c.postId === p.id).length;
    const hours = Math.max(0, (now - new Date(p.at).getTime()) / HOUR);
    const boost = p.kind === 'milestone' ? 1.6 : p.photo ? 1.3 : 1;
    const jitter = 0.7 + (hash(`${day}:${p.id}`) % 600) / 1000;
    return ((likeCount + commentCount * 3 + 2) * boost * jitter) / Math.pow(hours + 2, 1.1);
  };
  const ranked = candidates
    .map((p) => ({ p, s: score(p) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);

  const posts = new Map<PopularFilter, Post[]>([['all', ranked.slice(0, POPULAR_MAX)]]);
  for (const p of ranked) {
    const category = habitCategory(p.habit);
    posts.set(category, [...(posts.get(category) ?? []), p]);
  }
  const myCategories = [...new Set(myHabits.map((h) => habitCategory(h)))].filter((c) => posts.has(c));
  const rest = [...posts.keys()]
    .filter((k): k is CategoryId => k !== 'all' && !myCategories.includes(k as CategoryId))
    .sort((a, b) => (posts.get(b)?.length ?? 0) - (posts.get(a)?.length ?? 0));
  return { filters: ['all', ...myCategories, ...rest], posts };
}

/** 팔로잉 한 줄: 사람 하나 (나도 포함) */
export type FollowingRow = {
  id: string;
  author: PostAuthor;
  /** 다른 사람이면 그 사람 (나는 없음) */
  person?: Person;
  /** 가장 최근 게시물 */
  latest: Post;
  /** 반복마다 가장 최근 연속 일수 (최근 게시물의 반복은 빼고) */
  others: { habit: Post['habit']; days: number }[];
  doneToday: boolean;
};

function toRow(author: PostAuthor, posts: Post[], person?: Person): FollowingRow | null {
  // 달성 게시물은 그날 인증과 시각이 같아서, 인증 게시물을 먼저 보여줘요
  const latest = posts.find((p) => p.kind === 'checkIn') ?? posts[0];
  if (!latest) return null;
  const seen = new Set<string>([`${latest.habit.preset ?? ''}:${latest.habit.customTitle ?? ''}`]);
  const others: FollowingRow['others'] = [];
  for (const p of posts) {
    const key = `${p.habit.preset ?? ''}:${p.habit.customTitle ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    others.push({ habit: p.habit, days: p.days });
  }
  return { id: author.id, author, person, latest, others, doneToday: toDateKey(new Date(latest.at)) === toDateKey() };
}

/**
 * 팔로잉: 사람마다 한 줄 (나도 같이 섞여요). 오늘 한 사람이 위에 최근 순으로, 아직인 사람은 그 아래.
 * 반복이 많은 사람이 화면을 다 차지하지 않고, 누가 오늘 했는지 한눈에 보여요.
 */
export function useFollowingList(): FollowingRow[] {
  const following = useAppStore((s) => s.social.following);
  const me = useMe();
  const mine = useMyPosts();

  return useMemo(() => {
    const rows: FollowingRow[] = [];
    const myRow = toRow(me, mine);
    if (myRow) rows.push(myRow);
    for (const person of SAMPLE_PEOPLE) {
      if (!following.includes(person.id)) continue;
      const author = { id: person.id, username: person.username, displayName: person.displayName, isMe: false };
      const row = toRow(author, visiblePostsOf(person, true), person);
      if (row) rows.push(row);
    }
    return rows.sort((a, b) =>
      a.doneToday !== b.doneToday ? (a.doneToday ? -1 : 1) : b.latest.at.localeCompare(a.latest.at),
    );
  }, [following, me, mine]);
}
