/**
 * App data, stored on the device for now.
 *
 * When a server is added later, this is the file to swap: screens only use
 * the hooks and actions below, so they won't need to change much.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { buildSampleData } from '@/data/sample-history';
import { isSampleCommentId, isSamplePersonId } from '@/data/sample-people';
import { samplePhotoFor, samplePhotoUri } from '@/data/sample-photos';
import type { AppLanguage, LanguageSetting } from '@/i18n';
import { showSamples } from '@/lib/build';
import { habitCategory, type CategoryId } from '@/lib/categories';
import type { PresetId, VerifyMethod } from '@/lib/habits';
import type { Visibility } from '@/lib/posts';
import { addDays, summarizeStreak, toDateKey, type DateKey } from '@/lib/streak';
import { newestFirst } from '@/lib/dates';

import { appStorage } from './storage';

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  /** 주소 (나만 봐요, 피드에는 안 올라가요) */
  address?: string;
};

/** 시각은 따로 묻지 않아요: 인증한 시각이 기록에 남으니까요 */
export type QuestionType = 'yesno' | 'number';

/** 매일 인증할 때 답하는 질문 (예: 몇 시간 잤나요? → 숫자, 시간) */
export type Question = { id: string; text: string; type: QuestionType; unit?: string };

/** yesno: true/false, number: 숫자 */
export type AnswerValue = boolean | number;

/** 반복 하나에 둘 수 있는 질문 수 */
export const QUESTION_MAX = 5;

/** One thing the user repeats (예: 운동) */
export type Habit = {
  id: string;
  preset?: PresetId;
  customTitle?: string;
  method: VerifyMethod;
  place?: Place;
  questions?: Question[];
  /** 분류: 만들 때 정해지고 바뀌지 않아요 (이름을 바꿔도 그대로) */
  category?: CategoryId;
  /** 대표 사진: 내 사진이나 준비된 그림(sample:이름). 없으면 분류의 기본 그림 */
  cover?: string;
  createdAt: string;
};

/** One day's proof for a habit */
export type CheckIn = {
  id: string;
  habitId: string;
  day: DateKey;
  at: string;
  photoUri?: string;
  /** Meters from the saved spot, for location check-ins */
  distance?: number;
  /** 인증과 함께 남긴 한마디 (100자 이내) */
  note?: string;
  /** 매일 질문의 답 (질문 id → 답) */
  answers?: Record<string, AnswerValue>;
  /** 반복의 인증 방법과 다르게 인증한 날 (위치 반복인데 장소에 못 가서 사진으로) */
  method?: VerifyMethod;
  /** 광고로 이어간 날: 연속에는 들어가고, 총 횟수·게시물에는 안 들어가요 (lib/bridge.ts) */
  bridged?: boolean;
};

/** 반복 이름 최대 글자 수 */
export const HABIT_NAME_MAX = 30;
/** 한마디 최대 글자 수 */
export const NOTE_MAX = 100;
/** 프로필 소개 최대 글자 수 */
export const BIO_MAX = 80;
/** 댓글 최대 글자 수 */
export const COMMENT_MAX = 200;

/** 게시물에 단 댓글. authorId가 'me'면 내 댓글. parentId가 있으면 그 댓글에 단 답글 (답글은 한 단계만) */
export type Comment = { id: string; postId: string; authorId: string; text: string; at: string; parentId?: string };

export type { Visibility };

/** 내 계정과 공개 범위 설정 */
export type MyProfile = {
  username: string;
  displayName: string;
  /** 프로필 사진 (없으면 이름 첫 글자) */
  avatarUri?: string;
  /** 프로필 소개 한 줄 */
  bio?: string;
  /** 비공개 계정: 승인한 팔로워만 내 게시물을 봄 */
  isPrivate: boolean;
  /** 인증 게시물 공개 여부 */
  checkInVisibility: Visibility;
  /** 달성 게시물(○일 연속 달성) 공개 여부 */
  milestoneVisibility: Visibility;
};

/** 팔로우 관계 (사람 id 목록) */
export type Social = {
  /** 내가 팔로우 중 */
  following: string[];
  /** 내가 보낸 요청 (상대가 비공개 계정) */
  outgoing: string[];
  /** 나를 팔로우 중 */
  followers: string[];
  /** 나에게 온 요청 (내가 비공개 계정일 때) */
  incoming: string[];
};

export type FollowStatus = 'following' | 'requested' | 'none';

/** 알림: 아침·저녁(daily), 장소에 도착하면(arrival) */
export type ReminderSettings = { daily: boolean; arrival: boolean };

type AppState = {
  /** 이 기기의 기록이 누구 계정 것인지 (로그인한 계정 id, 서버를 쓸 때만). 다른 계정으로 로그인하면 비워요 */
  ownerId?: string;
  habits: Habit[];
  checkIns: CheckIn[];
  language: LanguageSetting;
  profile: MyProfile;
  social: Social;
  /** 내가 쓴 댓글 (예시 사용자의 댓글은 data/sample-people.ts에 있어요) */
  comments: Comment[];
  /** 내가 좋아요한 게시물 id */
  likes: string[];
  /** 내가 좋아요를 누른 댓글 id */
  commentLikes: string[];
  reminders: ReminderSettings;
  /** 알림 화면을 마지막으로 본 때 (새 알림 점) */
  activitySeenAt?: string;
  markActivitySeen: () => void;
  addHabit: (input: Omit<Habit, 'id' | 'createdAt'>) => Habit;
  /** Records today's check-in. Returns null if today was already done. */
  checkIn: (
    habitId: string,
    details?: { photoUri?: string; distance?: number; note?: string; method?: VerifyMethod },
  ) => CheckIn | null;
  /** 인증에 한마디를 붙이거나 고칩니다 (빈 글이면 지움) */
  setCheckInNote: (checkInId: string, note: string) => void;
  /** 인증에 사진을 붙이거나 뗍니다 (위치 인증에도 사진을 남길 수 있어요) */
  setCheckInPhoto: (checkInId: string, photoUri: string | undefined) => void;
  /** 이름을 바꿔요 (예시로 만든 반복도). 분류는 그대로예요 */
  renameHabit: (habitId: string, name: string) => void;
  /** 대표 사진을 바꿔요 */
  setHabitCover: (habitId: string, cover: string) => void;
  /** 장소를 더하거나 바꿔요 (위치 인증이 켜져요). 바로 적용되고, 연속과 총 횟수는 그대로예요 */
  setHabitPlace: (habitId: string, place: Place) => void;
  /** 장소를 빼요 (사진으로만 인증) */
  removeHabitPlace: (habitId: string) => void;
  /** 놓친 날들을 광고로 이어요 */
  bridgeDays: (habitId: string, days: DateKey[]) => void;
  setReminders: (patch: Partial<ReminderSettings>) => void;
  addQuestion: (habitId: string, question: Omit<Question, 'id'>) => void;
  removeQuestion: (habitId: string, questionId: string) => void;
  /** 질문을 to번째 자리로 옮겨요 (끌어서 순서 바꾸기). 인증 화면, 피드, 통계가 이 순서를 따라요 */
  moveQuestion: (habitId: string, questionId: string, to: number) => void;
  /** 답을 저장합니다. undefined면 지워요 */
  setAnswer: (checkInId: string, questionId: string, value: AnswerValue | undefined) => void;
  /** parentId: 답글이면 원래 댓글 id */
  addComment: (postId: string, text: string, parentId?: string) => void;
  deleteComment: (commentId: string) => void;
  toggleLike: (postId: string) => void;
  toggleCommentLike: (commentId: string) => void;
  setLanguage: (language: LanguageSetting) => void;
  /** 공개로 바꾸면 대기 중인 요청은 모두 수락됩니다 */
  updateProfile: (patch: Partial<MyProfile>) => void;
  /** 비공개 계정이면 요청, 공개 계정이면 바로 팔로우 */
  follow: (personId: string, personIsPrivate: boolean) => void;
  /** 팔로우 끊기 또는 보낸 요청 취소 */
  unfollow: (personId: string) => void;
  acceptRequest: (personId: string) => void;
  declineRequest: (personId: string) => void;
  /** Developer tool: sample people answer my sent requests */
  acceptOutgoingRequests: () => void;
  /** Developer tool: sample people follow me (or ask to, if I'm private) */
  receiveSampleFollows: (personIds: string[]) => void;
  /** Developer tool: add check-ins (with sample photos) for the `days` days before today */
  fillSampleHistory: (days: number) => void;
  /** Developer tool: replace my habits and check-ins with sample ones (streaks, answers, photos) */
  loadSampleData: (language: AppLanguage) => void;
  resetAll: () => void;
  /** 서버에서 받은 내 프로필·반복·인증으로 바꿔요 (이 기기에만 있던 반복·인증은 남겨서 서버로 올려요) */
  applyServerData: (data: { ownerId: string; profile?: MyProfile; habits: Habit[]; checkIns: CheckIn[] }) => void;
  /** 로그아웃: 이 기기의 기록을 모두 지워요 (언어와 알림 설정은 남겨요) */
  resetForSignOut: () => void;
};

const without = (list: string[], id: string) => list.filter((x) => x !== id);

/**
 * 예시 데이터 빼기: 예시 반복(sample-…)과 그 인증, 예시 사람(u_…)과의 팔로우,
 * 예시 게시물(u_…)에 단 내 댓글·좋아요, 예시 댓글(sc-…, sa-…)에 단 답글·좋아요
 */
export function withoutSamples(state: Partial<AppState>): Partial<AppState> {
  const sampleHabit = (id: string) => id.startsWith('sample-');
  const people = (list: string[] | undefined) => (list ?? []).filter((id) => !isSamplePersonId(id));
  return {
    ...state,
    ...(state.habits && { habits: state.habits.filter((h) => !sampleHabit(h.id)) }),
    ...(state.checkIns && { checkIns: state.checkIns.filter((c) => !sampleHabit(c.habitId)) }),
    ...(state.social && {
      social: {
        following: people(state.social.following),
        outgoing: people(state.social.outgoing),
        followers: people(state.social.followers),
        incoming: people(state.social.incoming),
      },
    }),
    ...(state.comments && {
      comments: state.comments.filter(
        (c) => !isSamplePersonId(c.postId) && !(c.parentId && isSampleCommentId(c.parentId)),
      ),
    }),
    ...(state.likes && { likes: state.likes.filter((id) => !isSamplePersonId(id)) }),
    ...(state.commentLikes && { commentLikes: state.commentLikes.filter((id) => !isSampleCommentId(id)) }),
  };
}
const withId = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

/**
 * Web preview photos are data URLs (shrunk when picked, see lib/shrink-photo.web.ts).
 * Browser storage is small (about 5MB), so keep only the newest few; blob URLs never survive a reload.
 */
const WEB_PHOTOS_KEPT = 12;
const WEB_PHOTO_MAX = 400_000;

function keepablePhotos(checkIns: CheckIn[]): CheckIn[] {
  const kept = new Set(
    checkIns
      .filter((c) => c.photoUri?.startsWith('data:') && c.photoUri.length <= WEB_PHOTO_MAX)
      .sort(newestFirst)
      .slice(0, WEB_PHOTOS_KEPT)
      .map((c) => c.id),
  );
  return checkIns.map(({ photoUri, ...rest }) => {
    if (!photoUri || photoUri.startsWith('blob:')) return rest;
    if (photoUri.startsWith('data:') && !kept.has(rest.id)) return rest;
    return { ...rest, photoUri };
  });
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** 처음 프로필: 아이디는 임시로 repeater0000 (처음 시작 3단계에서 바꿔요) */
const newProfile = (): MyProfile => ({
  username: `repeater${Math.floor(1000 + Math.random() * 9000)}`,
  displayName: '',
  isPrivate: false,
  checkInVisibility: 'public',
  milestoneVisibility: 'public',
});

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      habits: [],
      checkIns: [],
      language: 'system',
      profile: newProfile(),
      social: { following: [], outgoing: [], followers: [], incoming: [] },
      comments: [],
      likes: [],
      commentLikes: [],
      reminders: { daily: true, arrival: false },

      addHabit: (input) => {
        // 분류는 만들 때 정해서 저장해요 (나중에 추천 사전이 바뀌어도 그대로)
        const habit: Habit = {
          ...input,
          category: input.category ?? habitCategory(input),
          id: newId(),
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ habits: [...s.habits, habit] }));
        return habit;
      },

      checkIn: (habitId, details) => {
        const today = toDateKey();
        if (get().checkIns.some((c) => c.habitId === habitId && c.day === today)) return null;
        const note = details?.note?.trim().slice(0, NOTE_MAX);
        const entry: CheckIn = {
          id: newId(),
          habitId,
          day: today,
          at: new Date().toISOString(),
          ...details,
          note: note || undefined,
        };
        set((s) => ({ checkIns: [...s.checkIns, entry] }));
        return entry;
      },

      setCheckInNote: (checkInId, note) => {
        const clean = note.trim().slice(0, NOTE_MAX);
        set((s) => ({
          checkIns: s.checkIns.map((c) => (c.id === checkInId ? { ...c, note: clean || undefined } : c)),
        }));
      },

      setCheckInPhoto: (checkInId, photoUri) =>
        set((s) => ({
          checkIns: s.checkIns.map((c) => (c.id === checkInId ? { ...c, photoUri } : c)),
        })),

      setHabitCover: (habitId, cover) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === habitId ? { ...h, cover } : h)) })),

      renameHabit: (habitId, name) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            const title = name.trim().slice(0, HABIT_NAME_MAX);
            if (h.id !== habitId || !title) return h;
            // 예시 이름 대신 직접 쓴 이름으로. 분류는 바꾸기 전 그대로 고정
            return { ...h, customTitle: title, preset: undefined, category: habitCategory(h) };
          }),
        })),

      setHabitPlace: (habitId, place) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === habitId ? { ...h, place, method: 'location' } : h)) })),

      removeHabitPlace: (habitId) =>
        set((s) => ({
          habits: s.habits.map((h) => (h.id === habitId ? { ...h, place: undefined, method: 'photo' } : h)),
        })),

      bridgeDays: (habitId, days) =>
        set((s) => {
          const taken = new Set(s.checkIns.filter((c) => c.habitId === habitId).map((c) => c.day));
          const added: CheckIn[] = days
            .filter((day) => !taken.has(day))
            .map((day) => ({ id: newId(), habitId, day, at: `${day}T23:59:00`, bridged: true }));
          return { checkIns: [...s.checkIns, ...added] };
        }),

      setReminders: (patch) => set((s) => ({ reminders: { ...s.reminders, ...patch } })),

      markActivitySeen: () => set({ activitySeenAt: new Date().toISOString() }),

      addQuestion: (habitId, question) =>
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id === habitId && (h.questions?.length ?? 0) < QUESTION_MAX
              ? { ...h, questions: [...(h.questions ?? []), { ...question, id: newId() }] }
              : h,
          ),
        })),

      removeQuestion: (habitId, questionId) =>
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id === habitId ? { ...h, questions: (h.questions ?? []).filter((q) => q.id !== questionId) } : h,
          ),
        })),

      moveQuestion: (habitId, questionId, to) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== habitId) return h;
            const questions = [...(h.questions ?? [])];
            const from = questions.findIndex((q) => q.id === questionId);
            if (from < 0 || to < 0 || to >= questions.length || from === to) return h;
            const [moved] = questions.splice(from, 1);
            questions.splice(to, 0, moved);
            return { ...h, questions };
          }),
        })),

      setAnswer: (checkInId, questionId, value) =>
        set((s) => ({
          checkIns: s.checkIns.map((c) => {
            if (c.id !== checkInId) return c;
            const answers = { ...c.answers };
            if (value === undefined) delete answers[questionId];
            else answers[questionId] = value;
            return { ...c, answers };
          }),
        })),

      addComment: (postId, text, parentId) => {
        const clean = text.trim().slice(0, COMMENT_MAX);
        if (!clean) return;
        const comment: Comment = {
          id: newId(),
          postId,
          authorId: 'me',
          text: clean,
          at: new Date().toISOString(),
          ...(parentId ? { parentId } : {}),
        };
        set((s) => ({ comments: [...s.comments, comment] }));
      },

      // 댓글을 지우면 거기 단 내 답글도 같이 지워요
      deleteComment: (commentId) =>
        set((s) => ({
          comments: s.comments.filter((c) => c.id !== commentId && c.parentId !== commentId),
          commentLikes: without(s.commentLikes, commentId),
        })),

      toggleCommentLike: (commentId) =>
        set((s) => ({
          commentLikes: s.commentLikes.includes(commentId) ? without(s.commentLikes, commentId) : [...s.commentLikes, commentId],
        })),

      toggleLike: (postId) =>
        set((s) => ({ likes: s.likes.includes(postId) ? without(s.likes, postId) : [...s.likes, postId] })),

      setLanguage: (language) => set({ language }),

      updateProfile: (patch) =>
        set((s) => {
          const profile = { ...s.profile, ...patch };
          const goingPublic = s.profile.isPrivate && !profile.isPrivate;
          const social = goingPublic
            ? { ...s.social, followers: [...new Set([...s.social.followers, ...s.social.incoming])], incoming: [] }
            : s.social;
          return { profile, social };
        }),

      follow: (personId, personIsPrivate) =>
        set((s) => ({
          social: personIsPrivate
            ? { ...s.social, outgoing: withId(s.social.outgoing, personId) }
            : { ...s.social, following: withId(s.social.following, personId) },
        })),

      unfollow: (personId) =>
        set((s) => ({
          social: {
            ...s.social,
            following: without(s.social.following, personId),
            outgoing: without(s.social.outgoing, personId),
          },
        })),

      acceptRequest: (personId) =>
        set((s) => ({
          social: {
            ...s.social,
            incoming: without(s.social.incoming, personId),
            followers: withId(s.social.followers, personId),
          },
        })),

      declineRequest: (personId) =>
        set((s) => ({ social: { ...s.social, incoming: without(s.social.incoming, personId) } })),

      acceptOutgoingRequests: () =>
        set((s) => ({
          social: {
            ...s.social,
            following: [...new Set([...s.social.following, ...s.social.outgoing])],
            outgoing: [],
          },
        })),

      receiveSampleFollows: (personIds) =>
        set((s) => {
          const fresh = personIds.filter(
            (id) => !s.social.followers.includes(id) && !s.social.incoming.includes(id),
          );
          return {
            social: s.profile.isPrivate
              ? { ...s.social, incoming: [...s.social.incoming, ...fresh] }
              : { ...s.social, followers: [...s.social.followers, ...fresh] },
          };
        }),

      fillSampleHistory: (days) => {
        const today = toDateKey();
        const { habits, checkIns } = get();
        const existing = new Set(checkIns.map((c) => `${c.habitId}:${c.day}`));
        const added: CheckIn[] = [];
        for (const habit of habits) {
          for (let i = 1; i <= days; i++) {
            const day = addDays(today, -i);
            if (existing.has(`${habit.id}:${day}`)) continue;
            // sample answers: numbers wander around 6, yes on most days
            const answers = Object.fromEntries(
              (habit.questions ?? []).map((q, n) => [
                q.id,
                q.type === 'yesno' ? (i + n) % 4 !== 0 : Math.round((4 + ((i * 7 + n * 3) % 9) * 0.5) * 10) / 10,
              ]),
            );
            // 사진 인증은 매일, 위치 인증은 가끔 예시 그림을 붙여요
            const photo = habit.method === 'photo' || i % 4 === 1 ? samplePhotoUri(samplePhotoFor(habit.preset)) : undefined;
            added.push({ id: newId(), habitId: habit.id, day, at: `${day}T19:00:00`, answers, photoUri: photo });
          }
        }
        set({ checkIns: [...checkIns, ...added] });
      },

      loadSampleData: (language) =>
        set((s) => {
          const { habits, checkIns, following } = buildSampleData(language);
          // 팔로잉 피드가 비어 있으면 예시 사람 몇 명을 팔로우해서 같이 보여줘요
          const social = s.social.following.length ? s.social : { ...s.social, following };
          return { habits, checkIns, social };
        }),

      applyServerData: ({ ownerId, profile, habits, checkIns }) =>
        set((s) => {
          const habitIds = new Set(habits.map((h) => h.id));
          const checkInIds = new Set(checkIns.map((c) => c.id));
          return {
            ownerId,
            profile: profile ?? s.profile,
            habits: [...habits, ...s.habits.filter((h) => !habitIds.has(h.id))],
            checkIns: [...checkIns, ...s.checkIns.filter((c) => !checkInIds.has(c.id))],
          };
        }),

      resetForSignOut: () =>
        set({
          ownerId: undefined,
          habits: [],
          checkIns: [],
          comments: [],
          likes: [],
          commentLikes: [],
          activitySeenAt: undefined,
          social: { following: [], outgoing: [], followers: [], incoming: [] },
          profile: newProfile(),
        }),

      resetAll: () =>
        set({
          habits: [],
          checkIns: [],
          comments: [],
          likes: [],
          commentLikes: [],
          social: { following: [], outgoing: [], followers: [], incoming: [] },
        }),
    }),
    {
      name: 'do-repeat',
      version: 3,
      storage: appStorage,
      // v2: "time" questions were dropped; remove them and their answers from saved data
      migrate: (persisted, version) => {
        const state = persisted as Partial<AppState>;
        if (version < 3) {
          // v3: 분류는 바뀌지 않아요. 아직 저장 안 된 반복은 지금 분류로 고정
          state.habits = state.habits?.map((h) => (h.category ? h : { ...h, category: habitCategory(h) }));
        }
        if (version < 2) {
          const dropped = new Set<string>();
          state.habits = state.habits?.map((h) => {
            const questions = h.questions?.filter((q) => {
              const keep = (q.type as string) !== 'time';
              if (!keep) dropped.add(q.id);
              return keep;
            });
            return questions ? { ...h, questions } : h;
          });
          state.checkIns = state.checkIns?.map((c) => {
            if (!c.answers) return c;
            const answers = Object.fromEntries(Object.entries(c.answers).filter(([id]) => !dropped.has(id)));
            return { ...c, answers };
          });
        }
        return state as AppState;
      },
      // 실제 배포에서는 예전에 넣은 예시 데이터를 지워요 (예시 반복과 인증, 예시 사람 팔로우·댓글·좋아요)
      // 처음 열 때는 저장된 게 없어서 persisted가 undefined예요
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AppState>;
        return { ...current, ...(showSamples ? saved : withoutSamples(saved)) };
      },
      partialize: (s) => ({
        ownerId: s.ownerId,
        habits: s.habits,
        language: s.language,
        // A huge web data URL would fill browser storage; keep the photo only when it is reasonably small
        profile:
          s.profile.avatarUri && (/^blob:/.test(s.profile.avatarUri) || s.profile.avatarUri.length > 1_500_000)
            ? { ...s.profile, avatarUri: undefined }
            : s.profile,
        social: s.social,
        comments: s.comments,
        likes: s.likes,
        commentLikes: s.commentLikes,
        reminders: s.reminders,
        activitySeenAt: s.activitySeenAt,
        checkIns: keepablePhotos(s.checkIns),
      }),
    },
  ),
);

/** True once saved data has been loaded from the device. */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useAppStore.persist.onFinishHydration(onChange),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );
}

export function useHabit(id: string | undefined): Habit | undefined {
  return useAppStore((s) => s.habits.find((h) => h.id === id));
}

/** Days this habit was checked in */
export function useCheckInDays(habitId: string): DateKey[] {
  const checkIns = useAppStore((s) => s.checkIns);
  return useMemo(
    () => checkIns.filter((c) => c.habitId === habitId).map((c) => c.day),
    [checkIns, habitId],
  );
}

export function useFollowStatus(personId: string): FollowStatus {
  return useAppStore((s) =>
    s.social.following.includes(personId)
      ? 'following'
      : s.social.outgoing.includes(personId)
        ? 'requested'
        : 'none',
  );
}

/** 연속(이어간 날 포함)과 총 횟수(진짜 인증만) */
export function useStreak(habitId: string) {
  const checkIns = useAppStore((s) => s.checkIns);
  return useMemo(() => {
    const mine = checkIns.filter((c) => c.habitId === habitId);
    const summary = summarizeStreak(mine.map((c) => c.day));
    return { ...summary, total: new Set(mine.filter((c) => !c.bridged).map((c) => c.day)).size };
  }, [checkIns, habitId]);
}

/** 광고로 이어간 날들 */
export function useBridgedDays(habitId: string): DateKey[] {
  const checkIns = useAppStore((s) => s.checkIns);
  return useMemo(
    () => checkIns.filter((c) => c.habitId === habitId && c.bridged).map((c) => c.day),
    [checkIns, habitId],
  );
}
