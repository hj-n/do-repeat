import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatTimeInput, isValidTime } from '@/lib/questions';
import { useAppStore, type AnswerValue, type Question } from '@/store/app-store';

/** 오늘의 질문: 인증 하나에 대해 질문마다 답을 바로 저장해요 (나만 봐요) */
export function AnswerFields({ checkInId, questions }: { checkInId: string; questions: Question[] }) {
  const { t } = useTranslation();
  const answers = useAppStore((s) => s.checkIns.find((c) => c.id === checkInId)?.answers);
  const setAnswer = useAppStore((s) => s.setAnswer);

  return (
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-semibold">{t('answers.title')}</Text>
        <Text variant="muted" className="text-xs">
          {t('answers.onlyMe')}
        </Text>
      </View>
      {questions.map((question, i) => (
        <Fragment key={question.id}>
          {i > 0 ? <Separator /> : null}
          <AnswerField
            question={question}
            value={answers?.[question.id]}
            onChange={(value) => setAnswer(checkInId, question.id, value)}
          />
        </Fragment>
      ))}
    </View>
  );
}

type AnswerFieldProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue | undefined) => void;
};

function AnswerField({ question, value, onChange }: AnswerFieldProps) {
  const { t } = useTranslation();
  // 입력 중인 글자 (숫자·시각). 저장은 올바른 값일 때만 해요
  const [draft, setDraft] = useState(value === undefined || typeof value === 'boolean' ? '' : String(value));
  const timeInvalid = question.type === 'time' && draft.length > 0 && !isValidTime(draft);

  return (
    <View className="gap-1 py-3">
      <View className="flex-row items-center gap-3">
        <Text className="flex-1">{question.text}</Text>

        {question.type === 'yesno' ? (
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            accessibilityLabel={question.text}
            value={value === true ? 'yes' : value === false ? 'no' : ''}
            onValueChange={(v) => onChange(v === 'yes' ? true : v === 'no' ? false : undefined)}>
            <ToggleGroupItem value="yes" aria-label={t('answers.yes')} isFirst className="flex-none px-3">
              <Text numberOfLines={1}>{t('answers.yes')}</Text>
            </ToggleGroupItem>
            <ToggleGroupItem value="no" aria-label={t('answers.no')} isLast className="flex-none px-3">
              <Text numberOfLines={1}>{t('answers.no')}</Text>
            </ToggleGroupItem>
          </ToggleGroup>
        ) : (
          <View className="flex-row items-center gap-2">
            <Input
              accessibilityLabel={question.text}
              value={draft}
              placeholder={question.type === 'time' ? '07:30' : '0'}
              keyboardType={question.type === 'time' ? 'number-pad' : 'decimal-pad'}
              maxLength={question.type === 'time' ? 5 : 7}
              className="w-20 text-right"
              onChangeText={(text) => {
                if (question.type === 'time') {
                  const next = formatTimeInput(text);
                  setDraft(next);
                  if (!next) onChange(undefined);
                  else if (isValidTime(next)) onChange(next);
                  return;
                }
                const next = text.replace(/[^0-9.]/g, '');
                setDraft(next);
                const number = Number.parseFloat(next);
                onChange(next === '' || Number.isNaN(number) ? undefined : number);
              }}
            />
            {question.type === 'number' && question.unit ? (
              <Text className="text-muted-foreground">{question.unit}</Text>
            ) : null}
          </View>
        )}
      </View>
      {timeInvalid ? <Text className="text-destructive text-right text-xs">{t('answers.timeHint')}</Text> : null}
    </View>
  );
}
