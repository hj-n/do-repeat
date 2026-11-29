import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { QUESTION_MAX, useAppStore, type Habit, type QuestionType } from '@/store/app-store';

/** 반복의 매일 질문: 목록 + 추가 (예/아니오 · 숫자+단위 · 시각) */
export function QuestionEditor({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const addQuestion = useAppStore((s) => s.addQuestion);
  const removeQuestion = useAppStore((s) => s.removeQuestion);
  const questions = habit.questions ?? [];
  const [text, setText] = useState('');
  const [type, setType] = useState<QuestionType>('yesno');
  const [unit, setUnit] = useState('');

  const typeLabel = (q: QuestionType) =>
    q === 'yesno' ? t('habit.typeYesNo') : q === 'number' ? t('habit.typeNumber') : t('habit.typeTime');
  const full = questions.length >= QUESTION_MAX;

  const add = () => {
    if (!text.trim() || full) return;
    addQuestion(habit.id, {
      text: text.trim(),
      type,
      unit: type === 'number' && unit.trim() ? unit.trim() : undefined,
    });
    setText('');
    setUnit('');
  };

  return (
    <View className="gap-4">
      <View>
        {questions.length === 0 ? <Text className="text-muted-foreground py-2">{t('habit.noQuestions')}</Text> : null}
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
              <Button variant="link" size="sm" className="px-0" onPress={() => removeQuestion(habit.id, q.id)}>
                <Text className="text-muted-foreground">{t('habit.remove')}</Text>
              </Button>
            </View>
          </Fragment>
        ))}
      </View>

      {full ? (
        <Text variant="muted" className="text-xs">
          {t('habit.limit', { count: QUESTION_MAX })}
        </Text>
      ) : (
        <View className="gap-3">
          <View className="gap-2">
            <Label nativeID="question-text">{t('habit.questionLabel')}</Label>
            <Input
              aria-labelledby="question-text"
              accessibilityLabel={t('habit.questionLabel')}
              value={text}
              onChangeText={setText}
              placeholder={t('habit.questionPlaceholder')}
              maxLength={40}
            />
          </View>
          <View className="gap-2">
            <Label>{t('habit.typeLabel')}</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              className="self-start"
              accessibilityLabel={t('habit.typeLabel')}
              value={type}
              onValueChange={(v) => {
                if (v === 'yesno' || v === 'number' || v === 'time') setType(v);
              }}>
              {(['yesno', 'number', 'time'] as const).map((q, i) => (
                <ToggleGroupItem
                  key={q}
                  value={q}
                  aria-label={typeLabel(q)}
                  isFirst={i === 0}
                  isLast={i === 2}
                  className="flex-none px-3">
                  <Text numberOfLines={1}>{typeLabel(q)}</Text>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </View>
          {type === 'number' ? (
            <View className="gap-2">
              <Label nativeID="question-unit">{t('habit.unitLabel')}</Label>
              <Input
                aria-labelledby="question-unit"
                accessibilityLabel={t('habit.unitLabel')}
                value={unit}
                onChangeText={setUnit}
                placeholder={t('habit.unitPlaceholder')}
                maxLength={8}
                className="w-32"
              />
            </View>
          ) : null}
          <Button variant="secondary" className="self-start" disabled={!text.trim()} onPress={add}>
            <Text>{t('habit.addQuestion')}</Text>
          </Button>
        </View>
      )}
    </View>
  );
}
