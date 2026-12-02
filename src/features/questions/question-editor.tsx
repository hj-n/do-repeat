import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { ChevronsUpDown } from '@/lib/icons';
import { guessQuestion } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { QUESTION_MAX, useAppStore, type Habit, type QuestionType } from '@/store/app-store';

/** 답 형식 열과 삭제·추가 열의 너비 (줄마다 같아서 표처럼 맞아요) */
const TYPE_COL = 'w-32';
const ACTION_COL = 'w-12';

/** 반복의 기록 항목: 표(질문 | 답 형식) + 한 줄 추가 (예/아니오 · 숫자+단위, 질문을 보고 골라둬요) */
export function QuestionEditor({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const addQuestion = useAppStore((s) => s.addQuestion);
  const removeQuestion = useAppStore((s) => s.removeQuestion);
  const questions = habit.questions ?? [];
  const [text, setText] = useState('');
  // 직접 바꾼 답 형식 (없으면 질문을 보고 추천한 형식)
  const [typeOverride, setTypeOverride] = useState<QuestionType | null>(null);
  const guess = guessQuestion(text);
  const type = typeOverride ?? guess.type;
  const unit = type === 'number' ? guess.unit : undefined;

  const typeLabel = (q: QuestionType) =>
    q === 'yesno' ? t('habit.typeYesNo') : t('habit.typeNumber');
  const typeText = (q: QuestionType, u?: string) => (u ? `${typeLabel(q)} · ${u}` : typeLabel(q));
  const full = questions.length >= QUESTION_MAX;

  const add = () => {
    if (!text.trim() || full) return;
    addQuestion(habit.id, { text: text.trim(), type, unit });
    setText('');
    setTypeOverride(null);
  };

  return (
    <View>
      {/* 열 이름: 질문 | 답 형식 (입력칸 글자와 줄이 맞게 pl-3) */}
      <View className="flex-row items-center gap-2 pb-1">
        <Text variant="muted" className="flex-1 pl-3 text-xs">
          {t('habit.questionLabel')}
        </Text>
        <Text variant="muted" className={cn(TYPE_COL, 'pl-3 text-xs')}>
          {t('habit.typeLabel')}
        </Text>
        <View className={ACTION_COL} />
      </View>

      {questions.map((q) => (
        <Fragment key={q.id}>
          <Separator />
          <View className="flex-row items-center gap-2 py-3">
            <Text className="flex-1 pl-3">{q.text}</Text>
            <Text className={cn(TYPE_COL, 'text-muted-foreground pl-3 text-sm')} numberOfLines={1}>
              {typeText(q.type, q.unit)}
            </Text>
            <View className={cn(ACTION_COL, 'items-end')}>
              <ConfirmDelete description={q.text} onConfirm={() => removeQuestion(habit.id, q.id)}>
                <Button variant="link" size="sm" className="h-auto px-0">
                  <Text className="text-muted-foreground text-sm">{t('habit.remove')}</Text>
                </Button>
              </ConfirmDelete>
            </View>
          </View>
        </Fragment>
      ))}

      {full ? (
        <Text variant="muted" className="pl-3 pt-2 text-xs">
          {t('habit.limit', { count: QUESTION_MAX })}
        </Text>
      ) : (
        // 한 줄: [질문] [답 형식 ⇅] [추가]. 답 형식은 질문을 보고 골라두고, 누르면 바뀌어요 (예/아니오와 숫자 칸 너비는 같아요)
        <View className={cn('flex-row items-center gap-2', questions.length > 0 && 'pt-2')}>
          <Input
            accessibilityLabel={t('habit.questionLabel')}
            value={text}
            onChangeText={setText}
            placeholder={t('habit.questionPlaceholder')}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={add}
            className="flex-1"
          />
          <Button
            variant="outline"
            className={cn(TYPE_COL, 'h-10 justify-between px-3 sm:h-9')}
            accessibilityLabel={`${t('habit.typeLabel')}: ${typeText(type, unit)}`}
            onPress={() => setTypeOverride(type === 'yesno' ? 'number' : 'yesno')}>
            <Text className="shrink text-sm font-normal" numberOfLines={1}>
              {typeText(type, unit)}
            </Text>
            <Icon as={ChevronsUpDown} className="text-muted-foreground size-3.5" />
          </Button>
          <View className={cn(ACTION_COL, 'items-end')}>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 px-3"
              accessibilityLabel={t('habit.addQuestion')}
              disabled={!text.trim()}
              onPress={add}>
              <Text className="text-sm">{t('common.add')}</Text>
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}
