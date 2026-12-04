/**
 * Feed posts. There are two kinds (no free-form posts, no selfies):
 * - checkIn: one day's proof (a place name or a photo) with its streak (N-day streak / N일 연속)
 * - milestone: "○○ hit a 30-day streak"
 */
import type { ImageSourcePropType } from 'react-native';

import { photoSource } from '@/data/sample-photos';
import type { AnswerValue, Question } from '@/store/app-store';
import { newestFirst } from '@/lib/dates';

import type { PresetId, VerifyMethod } from './habits';
import { addDays, type DateKey } from './streak';

export type Visibility = 'public' | 'private';

export type PostAuthor = {
  id: string;
  username: string;
  displayName: string;
  isMe: boolean;
  avatarUri?: string;
};

export type HabitRef = { preset?: PresetId; customTitle?: string };

/** 같은 반복인지 가르는 열쇠 (프로필에서 반복 하나만 골라 볼 때): 기본 반복이면 그 id, 직접 쓴 반복이면 이름 */
export function habitKey(habit: HabitRef): string {
  return habit.preset ? `p:${habit.preset}` : `c:${habit.customTitle ?? ''}`;
}

type PostBase = {
  id: string;
  author: PostAuthor;
  habit: HabitRef;
  /** Streak count on that day (shown as N-day streak / N일 연속) */
  days: number;
  at: string;
  visibility: Visibility;
};

export type CheckInPost = PostBase & {
  kind: 'checkIn';
  /** 그날 어떻게 인증했나 (위치 반복도 장소에 못 간 날은 사진) */
  method: VerifyMethod;
  /** 이 반복을 지금까지 인증한 횟수 (이 인증 포함). 연속이 끊긴 날은 이 숫자를 보여줘요 */
  total: number;
  placeName?: string;
  photo?: ImageSourcePropType;
  /** 인증과 함께 남긴 한마디 */
  note?: string;
  /** 매일 질문의 답 (내 게시물에서만, 나만 봐요) */
  answers?: (Question & { value: AnswerValue })[];
};

export type MilestonePost = PostBase & { kind: 'milestone' };

export type Post = CheckInPost | MilestonePost;

const FIRST_MILESTONES = [7, 30, 50, 100, 200, 365];

/** Streak lengths that get a milestone post: 7, 30, 50, 100, 200, 365, then 400, 500, … */
export function isMilestone(days: number): boolean {
  return FIRST_MILESTONES.includes(days) || (days > 365 && days % 100 === 0);
}

/** Milestones from the first one up to at least `upTo` and `extra` more after it */
function milestonesThrough(upTo: number, extra: number): number[] {
  const list = [...FIRST_MILESTONES];
  while (list.filter((d) => d > upTo).length < extra) {
    const last = list[list.length - 1];
    list.push(last < 400 ? 400 : last + 100);
  }
  return list;
}

/**
 * Stops for the milestone line on a milestone post: always the whole way from 7 to 365 days,
 * so a longer streak fills more of the line (365 fills it all). Past 365 the streak itself is added at the end.
 * 7 → [7, 30, 50, 100, 200, 365] (first dot), 100 → same (fourth dot), 500 → [7, …, 365, 500] (all)
 */
export function milestoneStops(days: number): number[] {
  return days > 365 ? [...FIRST_MILESTONES, days] : [...FIRST_MILESTONES];
}

/** The next milestone after `days` */
export function nextMilestone(days: number): number {
  return milestonesThrough(days, 1).find((d) => d > days)!;
}

type MyHabit = HabitRef & { id: string; method: VerifyMethod; place?: { name: string }; questions?: Question[] };
type MyCheckIn = {
  id: string;
  habitId: string;
  day: DateKey;
  at: string;
  photoUri?: string;
  note?: string;
  answers?: Record<string, AnswerValue>;
  method?: VerifyMethod;
  bridged?: boolean;
};

/** Builds my posts from my check-ins: one per check-in, plus milestones. */
export function myPosts(
  author: PostAuthor,
  habits: MyHabit[],
  checkIns: MyCheckIn[],
  visibility: { checkIn: Visibility; milestone: Visibility },
): Post[] {
  const posts: Post[] = [];
  for (const habit of habits) {
    const mine = checkIns.filter((c) => c.habitId === habit.id).sort((a, b) => a.day.localeCompare(b.day));
    let run = 0;
    let total = 0;
    let previous: DateKey | null = null;
    for (const c of mine) {
      run = previous !== null && addDays(previous, 1) === c.day ? run + 1 : 1;
      previous = c.day;
      // 광고로 이어간 날: 연속은 이어지지만 게시물은 없어요
      if (c.bridged) continue;
      total += 1;
      const ref = { preset: habit.preset, customTitle: habit.customTitle };
      posts.push({
        kind: 'checkIn',
        id: `c-${c.id}`,
        author,
        habit: ref,
        days: run,
        at: c.at,
        visibility: visibility.checkIn,
        method: c.method ?? habit.method,
        total,
        placeName: habit.place?.name,
        photo: c.photoUri ? photoSource(c.photoUri) : undefined,
        note: c.note,
        answers: (habit.questions ?? [])
          .filter((q) => c.answers?.[q.id] !== undefined)
          .map((q) => ({ ...q, value: c.answers![q.id] })),
      });
      if (isMilestone(run)) {
        posts.push({
          kind: 'milestone',
          id: `m-${c.id}`,
          author,
          habit: ref,
          days: run,
          at: c.at,
          visibility: visibility.milestone,
        });
      }
    }
  }
  return posts;
}

/** Newest first; a milestone sits above the check-in that earned it. */
export function sortPosts(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    const byTime = newestFirst(a, b);
    if (byTime !== 0) return byTime;
    return a.kind === b.kind ? 0 : a.kind === 'milestone' ? -1 : 1;
  });
}
