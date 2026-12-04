import { useMemo } from 'react';

import { findPerson, sampleComments, sampleLikeCount, SAMPLE_PEOPLE, type Person } from '@/data/sample-people';
import { habitCategory, type CategoryId } from '@/lib/categories';
import type { Post, PostAuthor } from '@/lib/posts';
import { toDateKey } from '@/lib/streak';
import { useAppStore } from '@/store/app-store';
import { newestFirst } from '@/lib/dates';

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

/** 피드 한 칸: 게시물, 또는 사람 한 줄(요약) */
export type FeedItem = { type: 'post'; key: string; post: Post } | { type: 'row'; key: string; row: FollowingRow };

/**
 * 팔로잉 2~3개마다 팔로우하지 않은 사람 하나를 끼워 섞어요 (2, 3, 2, 3 …).
 * 한쪽이 먼저 떨어지면 남은 쪽을 이어서 보여줘요.
 */
export function interleave<T>(following: T[], others: T[]): T[] {
  const out: T[] = [];
  let f = 0;
  let o = 0;
  for (let round = 0; f < following.length || o < others.length; round++) {
    const take = round % 2 === 0 ? 2 : 3;
    for (let k = 0; k < take && f < following.length; k++) out.push(following[f++]);
    if (o < others.length) out.push(others[o++]);
  }
  return out;
}

export type FeedMode = 'summary' | 'posts';

/**
 * 피드 (한 화면): 나와 팔로우한 사람(최근 순) 사이사이에 팔로우하지 않은 사람(반응 많은 순)을 섞어요.
 * 팔로우하지 않은 사람 옆에는 [팔로우] 버튼이 있어서 구분돼요.
 * - 게시물: 게시물을 쭉 / 요약: 사람마다 한 줄
 * - 분류로 거르기: "전체"와 게시물이 있는 분류 (내 반복의 분류가 먼저)
 * - 누가 팔로우 중인지는 groupBasis로 나눠요: 화면에 들어올 때 정해서, 팔로우를 눌러도 순서가 바로 튀지 않아요
 */
export function useFeedList(mode: FeedMode, filter: PopularFilter, groupBasis: string[]): { filters: PopularFilter[]; items: FeedItem[] } {
  const following = useAppStore((s) => s.social.following);
  const myHabits = useAppStore((s) => s.habits);
  const likes = useAppStore((s) => s.likes);
  const me = useMe();
  const mine = useMyPosts();
  const activity = useSampleActivity();

  const groups = useMemo(() => {
    const friendIds = new Set(groupBasis);
    const friends = SAMPLE_PEOPLE.filter((p) => friendIds.has(p.id));
    const strangers = SAMPLE_PEOPLE.filter((p) => !friendIds.has(p.id));
    const friendPosts = [...mine, ...friends.flatMap((p) => visiblePostsOf(p, following.includes(p.id)))].sort(newestFirst);
    const strangerPosts = rankPopular({
      candidates: strangers.flatMap((p) => visiblePostsOf(p, following.includes(p.id))),
      likes,
      activity,
    });
    // 분류: 전체, 내 반복의 분류, 나머지는 게시물 많은 순
    const counts = new Map<CategoryId, number>();
    for (const p of [...friendPosts, ...strangerPosts]) {
      const c = habitCategory(p.habit);
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const myCategories = [...new Set(myHabits.map((h) => habitCategory(h)))].filter((c) => counts.has(c));
    const rest = [...counts.keys()].filter((c) => !myCategories.includes(c)).sort((a, b) => counts.get(b)! - counts.get(a)!);
    return { friendPosts, strangerPosts, friends, filters: ['all', ...myCategories, ...rest] as PopularFilter[] };
  }, [groupBasis, mine, following, likes, activity, myHabits]);

  return useMemo(() => {
    const active = groups.filters.includes(filter) ? filter : 'all';
    const match = (p: Post) => active === 'all' || habitCategory(p.habit) === active;
    const a = groups.friendPosts.filter(match);
    const b = groups.strangerPosts.filter(match).slice(0, POPULAR_MAX);

    if (mode === 'posts') {
      const toItem = (post: Post): FeedItem => ({ type: 'post', key: post.id, post });
      return { filters: groups.filters, items: interleave(a, b).map(toItem) };
    }

    // 요약: 사람마다 한 줄. 팔로잉(나 포함)은 오늘 한 사람이 위에 최근 순, 팔로우하지 않은 사람은 반응 많은 순으로 섞어요
    const byAuthor = (posts: Post[]) => {
      const map = new Map<string, Post[]>();
      for (const p of posts) map.set(p.author.id, [...(map.get(p.author.id) ?? []), p]);
      return map;
    };
    const friendRows: FollowingRow[] = [];
    for (const [id, posts] of byAuthor(a)) {
      const sorted = [...posts].sort(newestFirst);
      const row = toRow(id === me.id ? me : sorted[0].author, sorted, findPerson(id));
      if (row) friendRows.push(row);
    }
    friendRows.sort((x, y) => (x.doneToday !== y.doneToday ? (x.doneToday ? -1 : 1) : newestFirst(x.latest, y.latest)));
    const strangerRows: FollowingRow[] = [];
    for (const [id, posts] of byAuthor(b)) {
      const sorted = [...posts].sort(newestFirst);
      const row = toRow(sorted[0].author, sorted, findPerson(id));
      if (row) strangerRows.push(row);
    }
    const toItem = (row: FollowingRow): FeedItem => ({ type: 'row', key: row.id, row });
    return { filters: groups.filters, items: interleave(friendRows, strangerRows).map(toItem) };
  }, [groups, filter, mode, me]);
}

type RankInput = {
  candidates: Post[];
  likes: string[];
  activity: ReturnType<typeof useSampleActivity>;
};

/**
 * 추천 순위 (지금 시각 기준이라 훅 밖의 함수로 둬요): 최근 3일 공개 게시물.
 * 점수 = 반응(좋아요 + 댓글×3) ÷ 지난 시간, 사진 있는 인증과 달성 게시물은 조금 더.
 * 날마다 바뀌는 무작위를 살짝 섞어서 매번 같은 사람만 위에 있지 않게.
 */
function rankPopular({ candidates, likes, activity }: RankInput): Post[] {
  const now = Date.now();
  const day = toDateKey();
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
  return candidates
    .filter((p) => p.visibility === 'public' && now - new Date(p.at).getTime() < POPULAR_WINDOW)
    .map((p) => ({ p, s: score(p) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);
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
