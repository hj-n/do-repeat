/**
 * 예시 데이터: 연속 기록, 매일 질문의 답, 한마디, 사진이 있는 반복 3개.
 * 통계 그래프와 피드를 바로 볼 수 있게, 오늘을 기준으로 날짜를 만들어요.
 *
 * - 운동 (위치): 어제까지 21일 연속, 그 전에 5일 하고 끊김. 운동 시간이 점점 늘어요.
 * - 독서 (사진): 그저께까지 9일 연속이고 어제 놓쳤어요 (오늘 인증하면 광고로 이을 수 있어요). 그 전에는 띄엄띄엄.
 * - 물 마시기 (사진): 오늘까지 6일 연속.
 */
import type { AppLanguage } from '@/i18n';
import { DEFAULT_RADIUS } from '@/lib/habits';
import { addDays, toDateKey, type DateKey } from '@/lib/streak';
import type { AnswerValue, CheckIn, Habit } from '@/store/app-store';

import { samplePhotoUri, type SamplePhotoName } from './sample-photos';

type Copy = Record<AppLanguage, string>;

const TEXT = {
  minutes: { ko: '몇 분 운동했나요?', en: 'How many minutes?' },
  minutesUnit: { ko: '분', en: 'min' },
  stretch: { ko: '스트레칭 했나요?', en: 'Stretched?' },
  pages: { ko: '몇 쪽 읽었나요?', en: 'How many pages?' },
  pagesUnit: { ko: '쪽', en: 'pages' },
  focus: { ko: '집중 잘 됐나요?', en: 'Focused well?' },
  glasses: { ko: '몇 잔 마셨나요?', en: 'How many glasses?' },
  glassesUnit: { ko: '잔', en: 'glasses' },
  gym: { ko: '동네 헬스장', en: 'Local gym' },
  // 웹 미리보기의 흉내 위치와 같은 곳이라, 미리보기에서 바로 위치 인증이 돼요
  gymAddress: { ko: '서울특별시 중구 세종대로 110', en: '110 Sejong-daero, Jung-gu, Seoul' },
} satisfies Record<string, Copy>;

/** 며칠 전(0 = 오늘)에 남긴 한마디 */
const NOTES: Record<'exercise' | 'reading' | 'water', Record<number, Copy>> = {
  exercise: {
    1: { ko: '하체 한 날. 내일 계단이 무섭다', en: 'Leg day. Stairs will be hard tomorrow.' },
    3: { ko: '처음으로 한 시간 채움', en: 'First full hour.' },
    7: { ko: '2주 넘게 안 빠졌다', en: 'Two weeks and counting.' },
    12: { ko: '비 와서 갈까 말까 하다 갔다', en: 'Almost skipped for the rain. Went anyway.' },
    21: { ko: '다시 시작', en: 'Starting again.' },
  },
  reading: {
    2: { ko: '한 챕터 끝', en: 'Finished a chapter.' },
    5: { ko: '자기 전에 조금', en: 'A few pages before bed.' },
    10: { ko: '새 책 시작', en: 'New book.' },
  },
  water: {
    0: { ko: '아침에 한 잔부터', en: 'Started with a glass in the morning.' },
    3: { ko: '오후에 깜빡할 뻔', en: 'Nearly forgot this afternoon.' },
  },
};

/** 기록이 너무 반듯하지 않게 흔들어 주는 값 */
const WOBBLE = [0, 5, -4, 8, -2, 3, -6, 6, -3, 2];

const pad = (n: number) => String(n).padStart(2, '0');

type Entry = {
  daysAgo: number;
  /** 그날 인증한 시각 (시, 분) */
  time: [number, number];
  photo?: SamplePhotoName;
  answers: Record<string, AnswerValue | undefined>;
};

function toCheckIns(habitKey: keyof typeof NOTES, habitId: string, entries: Entry[], language: AppLanguage): CheckIn[] {
  const today = toDateKey();
  const now = new Date();
  return entries.map((e) => {
    const day: DateKey = addDays(today, -e.daysAgo);
    // 오늘 기록은 지금보다 늦은 시각이 되지 않게
    const [h, m] = e.daysAgo === 0 ? [now.getHours(), now.getMinutes()] : e.time;
    const answers = Object.fromEntries(
      Object.entries(e.answers).filter((pair): pair is [string, AnswerValue] => pair[1] !== undefined),
    );
    return {
      id: `sample-${habitKey}-${e.daysAgo}`,
      habitId,
      day,
      at: `${day}T${pad(h)}:${pad(m)}:00`,
      photoUri: e.photo ? samplePhotoUri(e.photo) : undefined,
      note: NOTES[habitKey][e.daysAgo]?.[language],
      answers,
    };
  });
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** 예시 데이터를 넣을 때 팔로우할 공개 계정 (팔로잉 피드와 "오늘 한 사람"이 보이게) */
const SAMPLE_FOLLOWING = ['u_mina', 'u_alex', 'u_leo', 'u_hana', 'u_theo'];

export function buildSampleData(language: AppLanguage): { habits: Habit[]; checkIns: CheckIn[]; following: string[] } {
  const today = toDateKey();
  const createdAt = (daysAgo: number) => `${addDays(today, -daysAgo)}T09:00:00`;

  const exercise: Habit = {
    id: 'sample-exercise',
    preset: 'exercise',
    method: 'location',
    place: {
      name: TEXT.gym[language],
      address: TEXT.gymAddress[language],
      latitude: 37.5665,
      longitude: 126.978,
      radius: DEFAULT_RADIUS,
    },
    questions: [
      { id: 'sample-q-minutes', text: TEXT.minutes[language], type: 'number', unit: TEXT.minutesUnit[language] },
      { id: 'sample-q-stretch', text: TEXT.stretch[language], type: 'yesno' },
    ],
    createdAt: createdAt(28),
  };
  // 어제까지 21일 연속 (오늘은 아직), 그 전 24~28일 전에 5일
  const exerciseEntries: Entry[] = [...range(1, 21), ...range(24, 28)].map((d) => ({
    daysAgo: d,
    time: [18 + (d % 3), (d * 17) % 60],
    // 위치 인증이지만 사흘에 한 번쯤 사진도 붙여요 (그림은 날마다 돌아가며)
    photo: d % 3 === 1 ? (['dumbbell', 'sneakers', 'yoga'] as const)[Math.floor(d / 3) % 3] : undefined,
    answers: {
      // 30분쯤에서 시작해 한 시간 넘게까지 늘어요. 9일 전, 16일 전은 답을 안 했어요
      'sample-q-minutes':
        d === 9 || d === 16 ? undefined : Math.max(20, Math.round((28 + (21 - d) * 1.5 + WOBBLE[d % 10]) / 5) * 5),
      'sample-q-stretch': d % 4 !== 2,
    },
  }));

  const reading: Habit = {
    id: 'sample-reading',
    preset: 'reading',
    method: 'photo',
    questions: [
      { id: 'sample-q-pages', text: TEXT.pages[language], type: 'number', unit: TEXT.pagesUnit[language] },
      { id: 'sample-q-focus', text: TEXT.focus[language], type: 'yesno' },
    ],
    createdAt: createdAt(20),
  };
  // 어제(1일 전)는 놓쳤어요: 홈에서 "1일 놓침", 오늘 인증하면 이어가기를 물어봐요
  const readingEntries: Entry[] = [...range(2, 10), ...range(12, 15), 17, ...range(19, 21)].map((d) => ({
    daysAgo: d,
    time: [22, (d * 23) % 60],
    photo: (['books', 'latte', 'moon'] as const)[d % 3],
    answers: {
      'sample-q-pages': 12 + ((d * 13) % 30),
      'sample-q-focus': d % 3 !== 0,
    },
  }));

  const water: Habit = {
    id: 'sample-water',
    preset: 'water',
    method: 'photo',
    questions: [
      { id: 'sample-q-glasses', text: TEXT.glasses[language], type: 'number', unit: TEXT.glassesUnit[language] },
    ],
    createdAt: createdAt(5),
  };
  // 오늘까지 6일 연속
  const waterEntries: Entry[] = range(0, 5).map((d) => ({
    daysAgo: d,
    time: [21, (d * 11) % 60],
    photo: (['water', 'apple'] as const)[d % 2],
    answers: { 'sample-q-glasses': [4, 7, 5, 8, 6, 6][d] },
  }));

  return {
    following: SAMPLE_FOLLOWING,
    habits: [exercise, reading, water],
    checkIns: [
      ...toCheckIns('exercise', exercise.id, exerciseEntries, language),
      ...toCheckIns('reading', reading.id, readingEntries, language),
      ...toCheckIns('water', water.id, waterEntries, language),
    ],
  };
}
