import type { TFunction } from 'i18next';

import type { AnswerValue, Question } from '@/store/app-store';

/** "7 시간", "예", "07:30" */
export function formatAnswer(question: Pick<Question, 'type' | 'unit'>, value: AnswerValue, t: TFunction): string {
  if (question.type === 'yesno') return value ? t('answers.yes') : t('answers.no');
  if (question.type === 'number') return question.unit ? `${value} ${question.unit}` : String(value);
  return String(value);
}

/** Adds the colon as you type: "0" → "0", "073" → "07:3", "0730" → "07:30". */
export function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** "07:30" → valid 24-hour time? */
export function isValidTime(value: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}
