/**
 * 반복 분류 (둘러보기에서 같은 분류끼리 묶어요).
 *
 * 이름은 각자 자유롭게 쓰지만 분류는 8개로 정해져 있어서, 언어가 달라도
 * (러닝, Running, 헬스) 같은 분류로 묶여요. 분류 이름은 i18n의 categories.*에 있어요.
 *
 * - 예시(운동, 산책 …)를 고르면 정해진 분류로
 * - 직접 쓰면 이름 속 단어로 추천 (아래 사전). 못 맞히면 '기록'
 * - 어느 쪽이든 첫 화면에서 바꿀 수 있어요 (만든 뒤에는 그대로)
 * 서버가 생기면 guessCategory만 AI 추천으로 바꾸면 돼요. 분류 8개는 그대로예요.
 */
import type { PresetId } from './habits';

export const CATEGORIES = ['exercise', 'health', 'reading', 'study', 'mind', 'journal', 'life', 'hobby'] as const;
export type CategoryId = (typeof CATEGORIES)[number];

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

/** 어디에도 안 맞으면 기록 ("기타"는 두지 않아요) */
export const FALLBACK_CATEGORY: CategoryId = 'journal';

const PRESET_CATEGORY: Record<PresetId, CategoryId> = {
  exercise: 'exercise',
  walk: 'exercise',
  reading: 'reading',
  study: 'study',
  water: 'health',
  meditate: 'mind',
  journal: 'journal',
};

/**
 * 추천 사전. 위에서부터 먼저 맞는 분류로 정해요
 * (예: "산책"은 운동이 먼저라 독서의 "책"에 안 걸리고, "식물 물 주기"는 생활이 건강보다 먼저).
 * 한국어는 띄어쓰기를 빼고 포함 여부로, 영어는 단어(구) 단위로 찾아요.
 */
const DICTIONARY: [CategoryId, string[]][] = [
  [
    'exercise',
    [
      '운동', '헬스', '러닝', '런닝', '달리기', '조깅', '뛰기', '걷기', '산책', '만보', '요가', '필라테스', '수영',
      '자전거', '라이딩', '등산', '홈트', '스트레칭', '스쿼트', '플랭크', '푸시업', '팔굽혀펴기', '턱걸이', '줄넘기',
      '크로스핏', '클라이밍', '테니스', '골프', '축구', '농구', '배드민턴', '복싱', '댄스', '춤', '계단', '마라톤', '웨이트',
      '피티', '윗몸일으키기', '런지', '버피', '복근', '코어', '러닝머신', '트레드밀', '사이클', '탁구', '볼링', '발레',
      'exercise', 'workout', 'gym', 'run', 'running', 'jog', 'jogging', 'walk', 'walking', 'steps', 'yoga',
      'pilates', 'swim', 'swimming', 'bike', 'cycling', 'hike', 'hiking', 'stretch', 'stretching', 'squat',
      'squats', 'plank', 'pushup', 'pushups', 'pullup', 'pullups', 'crossfit', 'climbing', 'tennis', 'golf',
      'soccer', 'football', 'basketball', 'badminton', 'boxing', 'dance', 'dancing', 'marathon', 'cardio',
      'lifting', 'fitness', 'training', 'pt', 'push ups', 'pull ups', 'sit ups', 'situps', 'lunges', 'burpees', 'abs',
      'core', 'treadmill', 'spin', 'ballet',
    ],
  ],
  [
    'study',
    [
      '공부', '영어', '일본어', '중국어', '스페인어', '프랑스어', '외국어', '단어', '토익', '토플', '자격증', '시험',
      '코딩', '프로그래밍', '알고리즘', '강의', '인강', '수학', '듀오링고', '회화', '문제풀기', '자기계발',
      'study', 'studying', 'learn', 'learning', 'english', 'japanese', 'chinese', 'spanish', 'french', 'german',
      'korean', 'language', 'vocab', 'vocabulary', 'coding', 'code', 'programming', 'leetcode', 'algorithm',
      'lecture', 'course', 'math', 'duolingo', 'exam', 'homework',
    ],
  ],
  [
    'hobby',
    [
      '그림', '드로잉', '스케치', '물감', '악기', '피아노', '기타연습', '우쿨렐레', '바이올린', '노래', '작곡', '글쓰기',
      '필사', '캘리', '뜨개', '레고', '퍼즐', '베이킹', '꽃꽂이',
      'draw', 'drawing', 'sketch', 'paint', 'painting', 'piano', 'guitar', 'ukulele', 'violin', 'music', 'sing',
      'singing', 'write', 'writing', 'calligraphy', 'knit', 'knitting', 'crochet', 'lego', 'puzzle', 'baking',
    ],
  ],
  [
    'mind',
    [
      '명상', '마음', '감사', '기도', '호흡', '묵상', '큐티', '확언',
      'meditate', 'meditation', 'mindfulness', 'mindful', 'gratitude', 'grateful', 'pray', 'prayer', 'breathe',
      'breathing', 'affirmation', 'affirmations',
    ],
  ],
  [
    'life',
    [
      '청소', '정리', '이불', '침구', '설거지', '빨래', '분리수거', '일찍일어나기', '기상', '미라클모닝', '아침루틴', '요리',
      '집밥', '도시락', '화분', '식물', '책상',
      'clean', 'cleaning', 'tidy', 'declutter', 'make bed', 'laundry', 'dishes', 'wake up', 'wake early',
      'early rise', 'morning routine', 'cook', 'cooking', 'meal prep', 'plants', 'chores',
    ],
  ],
  [
    'health',
    [
      '물', '영양제', '비타민', '약먹기', '수면', '숙면', '일찍자기', '시간자기', '금연', '금주', '식단', '다이어트', '샐러드', '채소', '과일', '커피',
      '단식', '양치', '치실', '스킨케어', '체중', '몸무게', '혈압',
      'water', 'hydrate', 'vitamin', 'vitamins', 'supplement', 'supplements', 'medicine', 'pills', 'sleep',
      'quit smoking', 'no smoking', 'sober', 'no alcohol', 'diet', 'salad', 'veggies', 'vegetables', 'fruit',
      'fasting', 'floss', 'flossing', 'skincare', 'weight', 'protein', 'no sugar', 'coffee', 'caffeine',
    ],
  ],
  [
    'reading',
    [
      '독서', '책', '읽기', '신문', '오디오북', '소설', '시집',
      'read', 'reading', 'book', 'books', 'novel', 'audiobook', 'newspaper', 'kindle', 'pages',
    ],
  ],
  [
    'journal',
    [
      '일기', '기록', '가계부', '다이어리', '블로그', '회고', '플래너', '사진', '메모',
      'journal', 'journaling', 'diary', 'log', 'blog', 'budget', 'expenses', 'planner', 'photo', 'memo', 'notes',
    ],
  ],
];

const HANGUL = /[ㄱ-힝]/;

/** 이름으로 분류 추천 (못 맞히면 기록) */
export function guessCategory(title: string): CategoryId {
  const lower = title.toLowerCase();
  const compact = lower.replace(/\s+/g, '');
  // 영어는 단어 경계로: "run"이 "brunch"에 걸리지 않게
  const words = ` ${lower.replace(/[^a-z0-9]+/g, ' ').trim()} `;
  for (const [category, keywords] of DICTIONARY) {
    const hit = keywords.some((k) => (HANGUL.test(k) ? compact.includes(k) : words.includes(` ${k} `)));
    if (hit) return category;
  }
  return FALLBACK_CATEGORY;
}

/** 반복의 분류: 고른 분류 → 예시의 분류 → 이름으로 추천 */
export function habitCategory(habit: { preset?: PresetId; customTitle?: string; category?: CategoryId }): CategoryId {
  if (habit.category) return habit.category;
  if (habit.preset) return PRESET_CATEGORY[habit.preset];
  return guessCategory(habit.customTitle ?? '');
}
