import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { SectionHeader } from '@/components/section-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { ChevronDown, ChevronsUpDown, ChevronUp } from '@/lib/icons';
import { guessQuestion } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { QUESTION_MAX, useAppStore, type Habit, type QuestionType } from '@/store/app-store';

/** 열 너비 (줄마다 같아서 목록과 입력 줄이 맞아요) */
const TYPE_COL = 'w-28';
const DELETE_COL = 'w-10';
const MOVE_COL = 'w-6';

/**
 * 반복 자세히 > 설정 > 기록 항목 (선택). 제목 줄까지 그려요.
 * - 열 이름: 질문 | 답 형식
 * - 하나도 없으면 입력 줄이 바로 보이고, 하나라도 있으면 제목 오른쪽 [추가]를 눌러야 맨 위에 나와요
 * - 줄마다 위·아래로 옮기기와 삭제. 이 순서대로 인증 화면, 피드, 통계에 나와요
 * - 답 형식은 질문을 보고 골라두고(몇 시간 → 숫자 · 시간), 누르면 바뀌어요
 */
export function QuestionEditor({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const addQuestion = useAppStore((s) => s.addQuestion);
  const removeQuestion = useAppStore((s) => s.removeQuestion);
  const moveQuestion = useAppStore((s) => s.moveQuestion);
  const questions = habit.questions ?? [];
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  // 직접 바꾼 답 형식 (없으면 질문을 보고 추천한 형식)
  const [typeOverride, setTypeOverride] = useState<QuestionType | null>(null);
  const guess = guessQuestion(text);
  const type = typeOverride ?? guess.type;
  const unit = type === 'number' ? guess.unit : undefined;

  const typeLabel = (q: QuestionType) => (q === 'yesno' ? t('habit.typeYesNo') : t('habit.typeNumber'));
  const typeText = (q: QuestionType, u?: string) => (u ? `${typeLabel(q)} · ${u}` : typeLabel(q));
  const full = questions.length >= QUESTION_MAX;
  const showForm = !full && (questions.length === 0 || adding);

  const close = () => {
    setAdding(false);
    setText('');
    setTypeOverride(null);
  };
  const add = () => {
    if (!text.trim() || full) return;
    addQuestion(habit.id, { text: text.trim(), type, unit });
    close();
  };

  return (
    <View className="gap-2">
      <SectionHeader
        title={t('habit.questions')}
        optional
        action={
          questions.length > 0 && !full ? (
            <Button variant="link" className="h-auto px-0 py-0" onPress={adding ? close : () => setAdding(true)}>
              <Text className={cn('text-sm', adding ? 'text-muted-foreground' : 'text-foreground')}>
                {adding ? t('common.cancel') : t('common.add')}
              </Text>
            </Button>
          ) : null
        }
      />

      {showForm || questions.length > 0 ? (
        <View>
          {/* 열 이름 (글자가 입력칸 글자와 줄이 맞게 pl-3) */}
          <View className="flex-row items-center gap-2 pb-1">
            <Text variant="muted" className="flex-1 pl-3 text-xs">
              {t('habit.questionLabel')}
            </Text>
            <Text variant="muted" className={cn(TYPE_COL, 'pl-2 text-xs')}>
              {t('habit.typeLabel')}
            </Text>
            <View className={DELETE_COL} />
            <View className={MOVE_COL} />
          </View>

          {/* 새 질문: 맨 위 한 줄 [질문] [답 형식 ⇅] [추가] */}
          {showForm ? (
            <View className="flex-row items-center gap-2 pb-2">
              <Input
                accessibilityLabel={t('habit.questionLabel')}
                value={text}
                onChangeText={setText}
                placeholder={t('habit.questionPlaceholder')}
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={add}
                autoFocus={adding}
                className="min-w-0 flex-1"
              />
              <Button
                variant="ghost"
                className={cn(TYPE_COL, 'h-10 justify-between gap-1 px-2 sm:h-9')}
                accessibilityLabel={`${t('habit.typeLabel')}: ${typeText(type, unit)}`}
                onPress={() => setTypeOverride(type === 'yesno' ? 'number' : 'yesno')}>
                <Text className="shrink text-sm font-normal" numberOfLines={1}>
                  {typeText(type, unit)}
                </Text>
                <Icon as={ChevronsUpDown} className="text-muted-foreground size-3.5" />
              </Button>
              {/* 삭제 칸 + 옮기기 칸 너비 (오른쪽 끝을 맞춰요) */}
              <View className="w-[72px] items-end">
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
          ) : null}

          {questions.map((q, i) => {
            const first = i === 0;
            const last = i === questions.length - 1;
            return (
              <Fragment key={q.id}>
                <Separator />
                <View className="flex-row items-center gap-2 py-3">
                  {/* 질문이 길면 줄을 바꿔요 (답 형식 칸은 그대로 보여요) */}
                  <Text className="min-w-0 flex-1 pl-3">{q.text}</Text>
                  <Text className={cn(TYPE_COL, 'text-muted-foreground pl-2 text-sm')} numberOfLines={2}>
                    {typeText(q.type, q.unit)}
                  </Text>
                  <View className={cn(DELETE_COL, 'items-end')}>
                    <ConfirmDelete description={q.text} onConfirm={() => removeQuestion(habit.id, q.id)}>
                      <Button variant="link" size="sm" className="h-auto px-0">
                        <Text className="text-muted-foreground text-sm">{t('habit.remove')}</Text>
                      </Button>
                    </ConfirmDelete>
                  </View>
                  {/* 위·아래로 옮기기 */}
                  <View className={cn(MOVE_COL, 'items-center')}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-6"
                      hitSlop={4}
                      disabled={first}
                      accessibilityLabel={`${t('habit.moveUp')}: ${q.text}`}
                      onPress={() => moveQuestion(habit.id, q.id, -1)}>
                      <Icon as={ChevronUp} className={cn('size-4', first ? 'text-muted-foreground/30' : 'text-muted-foreground')} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-6"
                      hitSlop={4}
                      disabled={last}
                      accessibilityLabel={`${t('habit.moveDown')}: ${q.text}`}
                      onPress={() => moveQuestion(habit.id, q.id, 1)}>
                      <Icon as={ChevronDown} className={cn('size-4', last ? 'text-muted-foreground/30' : 'text-muted-foreground')} />
                    </Button>
                  </View>
                </View>
              </Fragment>
            );
          })}
        </View>
      ) : null}

      {full ? (
        <Text variant="muted" className="pl-3 text-xs">
          {t('habit.limit', { count: QUESTION_MAX })}
        </Text>
      ) : null}
    </View>
  );
}
