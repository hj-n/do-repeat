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
import { QUESTION_MAX, useAppStore, type Habit, type QuestionType } from '@/store/app-store';

/** 반복의 매일 질문: 목록 + 한 줄 추가 (예/아니오 · 숫자+단위, 질문을 보고 골라둬요) */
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
  const typeText = unit ? `${typeLabel(type)} · ${unit}` : typeLabel(type);
  const full = questions.length >= QUESTION_MAX;

  const add = () => {
    if (!text.trim() || full) return;
    addQuestion(habit.id, { text: text.trim(), type, unit });
    setText('');
    setTypeOverride(null);
  };

  return (
    <View className="gap-4">
      {questions.length > 0 ? (
        <View>
          {questions.map((q, i) => (
          <Fragment key={q.id}>
            {i > 0 ? <Separator /> : null}
            <View className="flex-row items-center gap-3 py-3">
              <View className="flex-1 gap-0.5">
                <Text>{q.text}</Text>
                <Text variant="muted" className="text-xs">
                  {q.unit ? `${typeLabel(q.type)} · ${q.unit}` : typeLabel(q.type)}
                </Text>
              </View>
              <ConfirmDelete description={q.text} onConfirm={() => removeQuestion(habit.id, q.id)}>
                <Button variant="link" size="sm" className="px-0">
                  <Text className="text-muted-foreground">{t('habit.remove')}</Text>
                </Button>
              </ConfirmDelete>
            </View>
          </Fragment>
          ))}
        </View>
      ) : null}

      {full ? (
        <Text variant="muted" className="text-xs">
          {t('habit.limit', { count: QUESTION_MAX })}
        </Text>
      ) : (
        // 한 줄: [질문] [답 형식 ⇅] [추가]. 답 형식은 질문을 보고 골라두고, 누르면 바뀌어요
        <View className="flex-row items-center gap-2">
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
            variant="ghost"
            size="sm"
            className="h-10 gap-1 px-2 sm:h-9"
            accessibilityLabel={`${t('habit.typeLabel')}: ${typeText}`}
            onPress={() => setTypeOverride(type === 'yesno' ? 'number' : 'yesno')}>
            <Text className="text-muted-foreground text-sm" numberOfLines={1}>
              {typeText}
            </Text>
            <Icon as={ChevronsUpDown} className="text-muted-foreground size-3.5" />
          </Button>
          <Button
            variant="secondary"
            className="h-10 px-4 sm:h-9"
            accessibilityLabel={t('habit.addQuestion')}
            disabled={!text.trim()}
            onPress={add}>
            <Text>{t('common.add')}</Text>
          </Button>
        </View>
      )}
    </View>
  );
}
