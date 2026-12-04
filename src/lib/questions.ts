import type { TFunction } from 'i18next';

import type { AnswerValue, Question } from '@/store/app-store';

/**
 * 숫자 뒤에 단위: 한글 단위는 붙여 쓰고("51분", "6잔"), 영어 단위는 띄어 써요("51 min", "5 km").
 */
export function withUnit(value: string, unit?: string): string {
  if (!unit) return value;
  return /^[가-힣]/.test(unit) ? `${value}${unit}` : `${value} ${unit}`;
}

/** "7시간", "예" */
export function formatAnswer(question: Pick<Question, 'type' | 'unit'>, value: AnswerValue, t: TFunction): string {
  if (question.type === 'yesno') return value ? t('answers.yes') : t('answers.no');
  return withUnit(String(value), question.unit);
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

/** 한글·한자 같은 넓은 글자 */
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/;
const NARROW = /[\s.,:;'"!?|()[\]ilIjtf]/;

/**
 * 글자가 차지하는 너비 어림값 (px, 휴대폰 기본 글꼴 기준). 넓은 글자는 글자 크기만큼,
 * 띄어쓰기·마침표 같은 좁은 글자는 0.3배, 대문자·숫자는 0.62배, 나머지 영문은 0.55배.
 */
export function textWidthPx(text: string, fontSize: number): number {
  let width = 0;
  for (const ch of text) {
    if (WIDE.test(ch)) width += fontSize;
    else if (NARROW.test(ch)) width += fontSize * 0.3;
    else if (/[A-Z0-9]/.test(ch)) width += fontSize * 0.62;
    else width += fontSize * 0.55;
  }
  return width;
}

/** 입력칸 너비(px)를 넘는 부분은 잘라요: 질문이 한 줄에 다 보이는 데까지만 */
export function clampToWidth(text: string, maxPx: number, fontSize: number): string {
  let out = '';
  for (const ch of text) {
    if (textWidthPx(out + ch, fontSize) > maxPx) break;
    out += ch;
  }
  return out;
}
