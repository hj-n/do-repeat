import type { TFunction } from 'i18next';

import type { AnswerValue, Question } from '@/store/app-store';

/** "7 시간", "예" */
export function formatAnswer(question: Pick<Question, 'type' | 'unit'>, value: AnswerValue, t: TFunction): string {
  if (question.type === 'yesno') return value ? t('answers.yes') : t('answers.no');
  return question.unit ? `${value} ${question.unit}` : String(value);
}

/** "몇 시간", "how many pages" 뒤에 오면 단위로 써요 (긴 것부터 맞춰요) */
const KO_UNITS = ['페이지', '킬로', '시간', '걸음', '세트', '리터', '바퀴', '문제', '단어', '챕터', '분', '쪽', '잔', '개', '번', '회', '장', '권', '층', '곡', '줄', '명', '병', '알', 'km', 'kg', 'ml'];
const EN_UNITS = [
  'hours', 'hour', 'minutes', 'mins', 'pages', 'glasses', 'cups', 'times', 'km', 'miles', 'steps', 'sets', 'reps',
  'chapters', 'words', 'problems', 'laps', 'liters', 'kg', 'lbs', 'pills', 'songs',
];

/**
 * 질문을 보고 답 형식을 추천해요: "몇", "얼마", "how many/much/long"이 있으면 숫자, 아니면 예/아니오.
 * 숫자면 "몇 시간"의 "시간"처럼 단위도 찾아요. 사용자가 바꿀 수 있어요.
 */
export function guessQuestion(text: string): { type: Question['type']; unit?: string } {
  const lower = text.toLowerCase();
  const ko = lower.match(/몇\s*(.*)/);
  if (ko) {
    const rest = ko[1];
    const unit = KO_UNITS.find((u) => rest.startsWith(u));
    return { type: 'number', unit };
  }
  if (/얼마/.test(lower)) return { type: 'number' };
  const en = lower.match(/\bhow\s+(many|much|long)\b\s*([a-z]*)/);
  if (en) {
    const word = en[2];
    const unit = EN_UNITS.includes(word) ? word : en[1] === 'long' ? 'minutes' : undefined;
    return { type: 'number', unit };
  }
  return { type: 'yesno' };
}

/**
 * 질문 글자 폭 (한글·한자 등 넓은 글자는 2, 나머지는 1).
 * 질문이 두 줄을 넘지 않게 글자 수 대신 이 폭으로 제한해요 (한글 20자, 영어 40자쯤).
 */
export const QUESTION_WIDTH_MAX = 40;
const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/;

export function textWidth(text: string): number {
  let width = 0;
  for (const ch of text) width += WIDE.test(ch) ? 2 : 1;
  return width;
}

/** 폭을 넘으면 넘는 부분을 잘라요 */
export function clampWidth(text: string, max = QUESTION_WIDTH_MAX): string {
  let width = 0;
  let out = '';
  for (const ch of text) {
    width += WIDE.test(ch) ? 2 : 1;
    if (width > max) break;
    out += ch;
  }
  return out;
}
