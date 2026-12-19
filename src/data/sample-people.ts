/**
 * Sample people for the feed until a server exists.
 * Their posts are generated relative to "now" so the feed always looks fresh.
 */
import type { ImageSourcePropType } from 'react-native';

import { showSamples } from '@/lib/build';
import type { PresetId, VerifyMethod } from '@/lib/habits';
import { isMilestone, type Post, type Visibility } from '@/lib/posts';

import { sampleAvatarUri, SAMPLE_PHOTOS } from './sample-photos';

const photos = SAMPLE_PHOTOS;

type SampleHabit = {
  /** 예시 반복이면 preset, 직접 쓴 이름이면 customTitle */
  preset?: PresetId;
  customTitle?: string;
  method: VerifyMethod;
  placeName?: string;
  /** 사진 (여러 장이면 날마다 돌아가며) */
  photo?: ImageSourcePropType | ImageSourcePropType[];
  /** Streak as of the latest check-in */
  streak: number;
  /** Latest check-in was this many hours ago */
  hoursAgo: number;
  /** Note on the latest check-in */
  note?: string;
};

export type Person = {
  id: string;
  username: string;
  displayName: string;
  isPrivate: boolean;
  checkInVisibility: Visibility;
  milestoneVisibility: Visibility;
  /** Counts shown on their profile */
  followerCount: number;
  followingCount: number;
  bio?: string;
  /** 프로필 사진 (avatar:이름) */
  avatar?: string;
  habits: SampleHabit[];
};

/** 예시 사람들이 지금까지 인증한 날 수 (인증 뱃지). 없으면 가장 긴 연속으로 */
const SAMPLE_CHECK_IN_DAYS: Record<string, number> = {
  u_mina: 412,
  u_jun: 58,
  u_alex: 180,
  u_sora: 40,
  u_leo: 95,
  u_hana: 15,
  u_daniel: 33,
  u_yuna: 240,
  u_minho: 25,
  u_jiwoo: 6,
};

export function personCheckInDays(person: Person): number {
  return SAMPLE_CHECK_IN_DAYS[person.id] ?? Math.max(0, ...person.habits.map((h) => h.streak));
}

const PEOPLE: Person[] = [
  {
    id: 'u_mina', username: 'mina.runs', displayName: 'Mina', avatar: sampleAvatarUri('girl'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 214, followingCount: 180, bio: 'Morning runs by the river.',
    habits: [
      { preset: 'exercise', method: 'location', placeName: 'Han River Park', photo: [photos.sneakers, photos.sunrise], streak: 30, hoursAgo: 1.5, note: 'Easy 5k along the river this morning.' },
      { preset: 'reading', method: 'photo', photo: [photos.books, photos.latte], streak: 12, hoursAgo: 9, note: '오늘은 40쪽. 주말이면 다 읽을 듯' },
    ],
  },
  {
    id: 'u_jun', username: 'jun_reads', displayName: '준', avatar: sampleAvatarUri('bear'),
    isPrivate: true, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 88, followingCount: 102, bio: '출퇴근길 독서',
    habits: [{ preset: 'reading', method: 'photo', photo: [photos.moon, photos.books, photos.latte], streak: 45, hoursAgo: 3, note: '출근길 지하철에서 한 챕터' }],
  },
  {
    id: 'u_alex', username: 'alex.lifts', displayName: 'Alex', avatar: sampleAvatarUri('mountain'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 530, followingCount: 211, bio: 'Lifting 5x a week. Coffee after.',
    habits: [
      { preset: 'exercise', method: 'location', placeName: 'Iron Works Gym', photo: [photos.dumbbell, photos.sneakers], streak: 100, hoursAgo: 4, note: 'Leg day. 100 days without skipping one.' },
      { preset: 'water', method: 'photo', photo: [photos.water, photos.apple], streak: 7, hoursAgo: 6 },
    ],
  },
  {
    id: 'u_sora', username: 'sora', displayName: '소라', avatar: sampleAvatarUri('daisy'),
    isPrivate: true, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 41, followingCount: 63,
    habits: [{ preset: 'journal', method: 'photo', photo: [photos.notebook, photos.pencil], streak: 21, hoursAgo: 13 }],
  },
  {
    id: 'u_leo', username: 'leo.walks', displayName: 'Leo', avatar: sampleAvatarUri('shiba'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 152, followingCount: 149,
    habits: [{ preset: 'walk', method: 'location', placeName: 'Riverside Trail', photo: [photos.sunrise, photos.sneakers], streak: 50, hoursAgo: 2.5 }],
  },
  {
    id: 'u_hana', username: 'hana_daily', displayName: '하나', avatar: sampleAvatarUri('bunny'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 97, followingCount: 120, bio: '작은 습관 모으는 중',
    habits: [
      { preset: 'water', method: 'photo', photo: [photos.water, photos.apple], streak: 9, hoursAgo: 0.4, note: '오늘 벌써 네 잔째' },
      { preset: 'study', method: 'photo', photo: [photos.pencil, photos.laptop], streak: 3, hoursAgo: 7 },
    ],
  },
  {
    id: 'u_daniel', username: 'daniel.k', displayName: 'Daniel', avatar: sampleAvatarUri('cap'),
    isPrivate: false, checkInVisibility: 'private', milestoneVisibility: 'public',
    followerCount: 305, followingCount: 98,
    habits: [{ preset: 'exercise', method: 'photo', photo: [photos.dumbbell, photos.yoga], streak: 30, hoursAgo: 11 }],
  },
  {
    id: 'u_yuna', username: 'yuna.studies', displayName: '유나', avatar: sampleAvatarUri('cat'),
    isPrivate: true, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 66, followingCount: 70,
    habits: [{ preset: 'study', method: 'location', placeName: '중앙도서관', streak: 200, hoursAgo: 5 }],
  },
  // 직접 이름을 쓴 사람들: 이름은 달라도 분류(운동, 취미 …)로 둘러보기에서 같이 묶여요
  {
    id: 'u_theo', username: 'theo.runs', displayName: 'Theo', avatar: sampleAvatarUri('wave'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 188, followingCount: 140, bio: 'Running before the city wakes up.',
    habits: [{ customTitle: 'Morning run', method: 'location', placeName: 'Hyde Park', photo: [photos.sunrise], streak: 64, hoursAgo: 3, note: 'Foggy one today.' }],
  },
  {
    id: 'u_minho', username: 'minho.gym', displayName: '민호', avatar: sampleAvatarUri('frog'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 74, followingCount: 81,
    habits: [{ customTitle: '헬스', method: 'photo', photo: [photos.dumbbell, photos.apple], streak: 18, hoursAgo: 9 }],
  },
  {
    id: 'u_jiwoo', username: 'jiwoo.yoga', displayName: '지우', avatar: sampleAvatarUri('sunset'),
    isPrivate: false, checkInVisibility: 'public', milestoneVisibility: 'public',
    followerCount: 59, followingCount: 77,
    habits: [
      { customTitle: '아침 요가', method: 'location', placeName: '동네 요가원', photo: [photos.yoga], streak: 12, hoursAgo: 26 },
      { customTitle: '피아노 연습', method: 'photo', photo: [photos.guitar, photos.moon], streak: 5, hoursAgo: 20 },
    ],
  },
];

/** 예시 사람들. 실제 배포에는 없어요 (lib/build.ts) */
export const SAMPLE_PEOPLE: Person[] = showSamples ? PEOPLE : [];

/** 예시 사람 id는 모두 u_로 시작해요 (예시 게시물 id도 u_…, 예시 댓글은 sc-…, sa-…) */
export const isSamplePersonId = (id: string) => id.startsWith('u_');
export const isSampleCommentId = (id: string) => id.startsWith('sc-') || id.startsWith('sa-');

/** People who follow me / ask to, from the developer tool in Settings */
export const SAMPLE_FOLLOWER_IDS = ['u_sora', 'u_leo', 'u_hana'];

export function findPerson(id: string | undefined): Person | undefined {
  return SAMPLE_PEOPLE.find((p) => p.id === id);
}

const HOUR = 60 * 60 * 1000;
let cache: { builtAt: number; posts: Post[] } | null = null;

/** The last 3 days of each sample habit, plus milestones. */
export function samplePosts(now = Date.now()): Post[] {
  if (cache && now - cache.builtAt < HOUR) return cache.posts;
  const posts: Post[] = [];
  for (const person of SAMPLE_PEOPLE) {
    const author = { id: person.id, username: person.username, displayName: person.displayName, avatarUri: person.avatar, isMe: false };
    person.habits.forEach((habit, h) => {
      for (let k = 0; k < 3; k++) {
        const days = habit.streak - k;
        if (days < 1) break;
        const at = new Date(now - (habit.hoursAgo + 24 * k) * HOUR).toISOString();
        const base = { author, habit: { preset: habit.preset, customTitle: habit.customTitle }, days, at };
        posts.push({
          ...base,
          kind: 'checkIn',
          id: `${person.id}-${h}-${k}`,
          visibility: person.checkInVisibility,
          method: habit.method,
          // 예시 사용자는 연속만 알아서, 총 횟수는 연속과 같다고 봐요
          total: days,
          placeName: habit.placeName,
          photo: Array.isArray(habit.photo) ? habit.photo[k % habit.photo.length] : habit.photo,
          note: k === 0 ? habit.note : undefined,
        });
        if (isMilestone(days)) {
          posts.push({ ...base, kind: 'milestone', id: `${person.id}-${h}-${k}-m`, visibility: person.milestoneVisibility });
        }
      }
    });
  }
  cache = { builtAt: now, posts };
  return posts;
}

/** Can I see this person's posts at all? */
export function canSeeAccount(person: Person, following: boolean): boolean {
  return !person.isPrivate || following;
}

/**
 * Comments from sample people: [post id, author id, text, minutes after the post, reply to (seed index)].
 * A reply points at the seed index of the comment it answers (one level only).
 */
const COMMENT_SEEDS: [string, string, string, number, number?][] = [
  ['u_mina-0-0-m', 'u_alex', 'Congrats on 30 days!', 12],
  ['u_mina-0-0-m', 'u_hana', '대단해요 👏', 40],
  ['u_mina-0-0', 'u_leo', 'Nice route. Which bridge do you start from?', 30],
  ['u_mina-1-0', 'u_jun', '무슨 책이에요?', 25],
  ['u_mina-1-0', 'u_mina', '소설이에요! 거의 다 읽었어요', 48, 3],
  ['u_alex-0-0-m', 'u_leo', '100 days, legend.', 20],
  ['u_alex-0-0-m', 'u_mina', 'See you at the gym tomorrow', 55],
  ['u_leo-0-0-m', 'u_daniel', 'Halfway to 100!', 30],
  ['u_hana-0-0', 'u_mina', '저도 물 마시기 같이 해요', 5],
  ['u_jun-0-0', 'u_sora', '45일째 멋져요', 15],
  ['u_yuna-0-0-m', 'u_jun', '200일 축하해!', 35],
  ['u_mina-0-0-m', 'u_mina', 'Thank you Alex!', 30, 0],
  ['u_mina-0-0', 'u_mina', '@leo.walks Banpo Bridge! Join anytime 🙂', 52, 2],
  ['u_alex-0-0-m', 'u_alex', 'Thanks Leo 💪', 41, 5],
  ['u_alex-0-0-m', 'u_alex', '@mina.runs 7am as usual', 70, 6],
  ['u_jun-0-0', 'u_jun', '고마워요!', 32, 9],
  ['u_yuna-0-0-m', 'u_yuna', '고마워 🙌', 50, 10],
];

export type SampleComment = { id: string; postId: string; authorId: string; text: string; at: string; parentId?: string };

/** Sample comments, timed relative to their posts (never in the future). */
export function sampleComments(now = Date.now()): SampleComment[] {
  const byId = new Map(samplePosts(now).map((p) => [p.id, p]));
  return COMMENT_SEEDS.flatMap(([postId, authorId, text, minutes, replyTo], i) => {
    const post = byId.get(postId);
    if (!post) return [];
    const at = Math.min(new Date(post.at).getTime() + minutes * 60_000, now - 60_000);
    return [{ id: `sc-${i}`, postId, authorId, text, at: new Date(at).toISOString(), ...(replyTo !== undefined ? { parentId: `sc-${replyTo}` } : {}) }];
  });
}

/** Likes from other people on a sample comment: 0–8, about a third have none (my own like is added on top). */
export function sampleCommentLikeCount(commentId: string): number {
  if (!commentId.startsWith('sc-') && !commentId.startsWith('sa-')) return 0;
  let hash = 0;
  for (const ch of commentId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return Math.max(0, (hash % 12) - 3);
}

/** Likes from other people on a sample post (my own like is added on top). */
export function sampleLikeCount(postId: string): number {
  if (!postId.startsWith('u_')) return 0;
  let hash = 0;
  for (const ch of postId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (postId.endsWith('-m') ? 24 : 3) + (hash % 40);
}
