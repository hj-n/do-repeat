import { useMemo } from 'react';
import type { ImageSourcePropType } from 'react-native';

import { canSeeAccount, SAMPLE_PEOPLE, type Person } from '@/data/sample-people';
import { habitCategory, type CategoryId } from '@/lib/categories';
import type { CheckInPost } from '@/lib/posts';
import { toDateKey } from '@/lib/streak';
import { useAppStore } from '@/store/app-store';

import { visiblePostsOf } from './use-feed';

type PersonHabit = Person['habits'][number];

/** 둘러보기 한 줄: 이 분류에서 그 사람의 가장 긴 반복 */
export type ExploreRow = {
  person: Person;
  habit: PersonHabit;
  /** 최근 사진 (볼 수 있는 인증만, 최대 3장) */
  photos: ImageSourcePropType[];
};

const sameHabit = (post: CheckInPost, habit: PersonHabit) =>
  post.habit.preset === habit.preset && post.habit.customTitle === habit.customTitle;

/**
 * 둘러보기: 분류별 사람 목록 (연속 일수 긴 순).
 * 분류 칩은 내 반복의 분류가 먼저, 그다음 사람이 많은 순. 사람이 없는 분류는 내 분류일 때만 보여요.
 */
export function useExplore(): { categories: { id: CategoryId; count: number }[]; rows: Map<CategoryId, ExploreRow[]> } {
  const following = useAppStore((s) => s.social.following);
  const myHabits = useAppStore((s) => s.habits);

  return useMemo(() => {
    const rows = new Map<CategoryId, ExploreRow[]>();
    for (const person of SAMPLE_PEOPLE) {
      const isFollowing = following.includes(person.id);
      if (!canSeeAccount(person, isFollowing)) continue;
      const posts = visiblePostsOf(person, isFollowing).filter((p): p is CheckInPost => p.kind === 'checkIn');
      // 한 사람이 같은 분류에 반복이 여럿이면 가장 긴 것 하나만
      const best = new Map<CategoryId, PersonHabit>();
      for (const habit of person.habits) {
        const category = habitCategory(habit);
        const current = best.get(category);
        if (!current || habit.streak > current.streak) best.set(category, habit);
      }
      for (const [category, habit] of best) {
        const photos = posts
          .filter((p) => sameHabit(p, habit) && p.photo)
          .slice(0, 3)
          .map((p) => p.photo!);
        rows.set(category, [...(rows.get(category) ?? []), { person, habit, photos }]);
      }
    }
    for (const list of rows.values()) list.sort((a, b) => b.habit.streak - a.habit.streak);

    const mine = [...new Set(myHabits.map((h) => habitCategory(h)))];
    const others = [...rows.keys()]
      .filter((id) => !mine.includes(id))
      .sort((a, b) => (rows.get(b)?.length ?? 0) - (rows.get(a)?.length ?? 0));
    const categories = [...mine, ...others].map((id) => ({ id, count: rows.get(id)?.length ?? 0 }));
    return { categories, rows };
  }, [following, myHabits]);
}

/** 팔로잉 맨 위 한 줄: 내가 팔로우하는 사람 중 오늘 인증한 사람 (최근 순) */
export function useTodayFollowing(): { person: Person; posts: CheckInPost[] }[] {
  const following = useAppStore((s) => s.social.following);

  return useMemo(() => {
    const today = toDateKey();
    return SAMPLE_PEOPLE.filter((p) => following.includes(p.id))
      .map((person) => ({
        person,
        posts: visiblePostsOf(person, true).filter(
          (p): p is CheckInPost => p.kind === 'checkIn' && toDateKey(new Date(p.at)) === today,
        ),
      }))
      .filter((entry) => entry.posts.length > 0)
      .sort((a, b) => b.posts[0].at.localeCompare(a.posts[0].at));
  }, [following]);
}
