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
