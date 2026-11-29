import type { TFunction } from 'i18next';

import type { AnswerValue, Question } from '@/store/app-store';

/** "7 시간", "예" */
export function formatAnswer(question: Pick<Question, 'type' | 'unit'>, value: AnswerValue, t: TFunction): string {
  if (question.type === 'yesno') return value ? t('answers.yes') : t('answers.no');
  return question.unit ? `${value} ${question.unit}` : String(value);
}
