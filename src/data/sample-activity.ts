/**
 * 서버가 생기기 전까지: 예시 사람들이 내 최근 인증(7일)에 남기는 좋아요와 댓글.
 * 내 인증 id로 정해지는 "무작위"라 화면을 다시 열어도 똑같아요.
 * 서버가 생기면 이 파일 대신 서버에서 받은 반응을 쓰면 돼요.
 */
import { showSamples } from '@/lib/build';
import type { CheckIn } from '@/store/app-store';

import type { SampleComment } from './sample-people';

export type SampleLike = { postId: string; personId: string; at: string };

const COMMENTS = ['대단해요', '저도 오늘 했어요', '꾸준함 최고', 'Nice one!', 'Keep going!', '오늘도 👏'];
const WEEK = 7 * 24 * 60 * 60 * 1000;

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** 내 인증 게시물 id (lib/posts.ts의 myPosts와 같은 규칙) */
export const myCheckInPostId = (checkIn: CheckIn) => `c-${checkIn.id}`;

export function sampleActivity(
  checkIns: CheckIn[],
  peopleIds: string[],
  now = Date.now(),
): { likes: SampleLike[]; comments: SampleComment[] } {
  const likes: SampleLike[] = [];
  const comments: SampleComment[] = [];
  // 실제 배포에는 예시 반응이 없어요
  if (!showSamples || peopleIds.length === 0) return { likes, comments };
  for (const c of checkIns) {
    if (c.bridged) continue;
    const posted = new Date(c.at).getTime();
    if (Number.isNaN(posted) || now - posted > WEEK || posted > now) continue;
    const postId = myCheckInPostId(c);
    // 반응은 올린 뒤 몇 분~몇 시간 사이에, 지금보다 늦지 않게
    const later = (seed: string) => new Date(Math.min(posted + (5 + (hash(seed) % 240)) * 60_000, now - 60_000)).toISOString();
    for (const personId of peopleIds) {
      if (hash(postId + personId) % 3 !== 0) likes.push({ postId, personId, at: later(postId + personId) });
    }
    if (hash(postId) % 3 === 0) {
      const authorId = peopleIds[hash(postId + 'c') % peopleIds.length];
      comments.push({
        id: `sa-${c.id}`,
        postId,
        authorId,
        text: COMMENTS[hash(postId + 't') % COMMENTS.length],
        at: later(postId + 'comment'),
      });
    }
  }
  return { likes, comments };
}
