import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { useScrollLock } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { ChevronsUpDown, Plus } from '@/lib/icons';
import { clampWidth, guessQuestion } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { QUESTION_MAX, useAppStore, type Habit, type QuestionType } from '@/store/app-store';

import { DraggableRow } from './draggable-row';

/** 열 너비: 맨 앞 손잡이 · 질문(나머지) · 답 형식 · 삭제/추가. 줄마다 같아서 열이 맞아요 */
const LEAD_COL = 'w-5';
const TYPE_COL = 'w-[84px]';
const ACTION_COL = 'w-9';
/** 질문 한 줄 높이 (leading-5) */
const LINE_HEIGHT = 20;

type Drag = { id: string; from: number; to: number; height: number };

/**
 * 반복 자세히 > 설정 > 기록 항목 (선택). 제목 줄까지 그려요.
 * - 표처럼 열 이름(질문 | 답 형식). 칸(테두리) 없이 줄과 구분선만
 * - 하나도 없으면 입력 줄이 바로 보이고, 하나라도 있으면 제목 오른쪽 [추가]를 눌러야 맨 위에 나와요
 * - 맨 앞 점 여섯 개를 잡고 끌어서 순서를 바꿔요. 이 순서대로 인증 화면, 피드, 통계에 나와요
 * - 질문은 두 줄까지 (한글 20자쯤, 폭으로 제한해서 칸을 넘지 않아요). 답 형식은 질문을 보고 골라두고, 누르면 바뀌어요
 */
export function QuestionEditor({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const addQuestion = useAppStore((s) => s.addQuestion);
  const removeQuestion = useAppStore((s) => s.removeQuestion);
  const moveQuestion = useAppStore((s) => s.moveQuestion);
  const lockScroll = useScrollLock();
  const questions = habit.questions ?? [];
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [inputHeight, setInputHeight] = useState(LINE_HEIGHT);
  // 직접 바꾼 답 형식 (없으면 질문을 보고 추천한 형식)
  const [typeOverride, setTypeOverride] = useState<QuestionType | null>(null);
  const guess = guessQuestion(text);
  const type = typeOverride ?? guess.type;
  const unit = type === 'number' ? guess.unit : undefined;

  // 끌기: 줄마다 높이를 재 두고(위치는 지금 순서로 높이를 더해 계산), 끄는 줄의 가운데가 어느 줄을 넘었는지로 새 자리를 정해요
  const heights = useRef<Record<string, number>>({});
  // 화면 그리기용(state)과 손가락 이벤트용(ref)을 같이 둬요
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const updateDrag = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const typeLabel = (q: QuestionType) => (q === 'yesno' ? t('habit.typeYesNo') : t('habit.typeNumber'));
  const typeText = (q: QuestionType, u?: string) => (u ? `${typeLabel(q)} · ${u}` : typeLabel(q));
  const full = questions.length >= QUESTION_MAX;
  const showForm = !full && (questions.length === 0 || adding);

  const close = () => {
    setAdding(false);
    setText('');
    setInputHeight(LINE_HEIGHT);
    setTypeOverride(null);
  };
  const add = () => {
    if (!text.trim() || full) return;
    addQuestion(habit.id, { text: text.trim(), type, unit });
    close();
  };

  const startDrag = (id: string, index: number) => {
    lockScroll(true);
    updateDrag({ id, from: index, to: index, height: heights.current[id] ?? 0 });
  };
  const moveDrag = (id: string, dy: number) => {
    const current = dragRef.current;
    if (!current) return;
    // 지금 순서대로 줄의 위·가운데 위치
    let top = 0;
    const mids: Record<string, number> = {};
    let myTop = 0;
    for (const q of questions) {
      const h = heights.current[q.id] ?? 0;
      if (q.id === id) myTop = top;
      mids[q.id] = top + h / 2;
      top += h;
    }
    const center = myTop + (heights.current[id] ?? 0) / 2 + dy;
    const to = questions.filter((q) => q.id !== id && mids[q.id] < center).length;
    if (to !== current.to) updateDrag({ ...current, to });
  };
  const endDrag = () => {
    const done = dragRef.current;
    lockScroll(false);
    updateDrag(null);
    if (done && done.to !== done.from) moveQuestion(habit.id, done.id, done.to);
  };
  /** 끄는 동안 다른 줄이 비켜주는 거리 */
  const shiftOf = (index: number): number => {
    if (!drag) return 0;
    if (drag.from < drag.to && index > drag.from && index <= drag.to) return -drag.height;
    if (drag.to < drag.from && index >= drag.to && index < drag.from) return drag.height;
    return 0;
  };

  return (
    <View className="gap-2">
      <SectionHeader
        title={t('habit.questions')}
        optional
        action={
          questions.length > 0 && !full ? (
            <Button variant="link" className="h-auto px-0 py-0" onPress={adding ? close : () => setAdding(true)}>
              <Text className={cn('text-sm', adding ? 'text-muted-foreground' : 'text-foreground font-semibold')}>
                {adding ? t('common.cancel') : t('common.add')}
              </Text>
            </Button>
          ) : null
        }
      />

      {showForm || questions.length > 0 ? (
        <View className={cn(Platform.select({ web: 'select-none' }))}>
          {/* 열 이름 */}
          <View className="flex-row items-center gap-2 pb-1">
            <View className={LEAD_COL} />
            <Text variant="muted" className="flex-1 text-xs">
              {t('habit.questionLabel')}
            </Text>
            <Text variant="muted" className={cn(TYPE_COL, 'text-xs')}>
              {t('habit.typeLabel')}
            </Text>
            <View className={ACTION_COL} />
          </View>

          {/* 새 질문: 맨 위 줄. 칸 없이 [+ 질문] [답 형식 ⇅] [추가] */}
          {showForm ? (
            <>
              <Separator />
              <View className="flex-row items-center gap-2 py-3">
                <View className={cn(LEAD_COL, 'items-center')}>
                  <Icon as={Plus} className="text-muted-foreground/60 size-4" />
                </View>
                {/* 길면 두 줄까지 늘어나요 (엔터는 줄바꿈이 아니라 추가) */}
                <Input
                  accessibilityLabel={t('habit.questionLabel')}
                  value={text}
                  onChangeText={(v) => setText(clampWidth(v.replace(/\n/g, ' ')))}
                  placeholder={t('habit.questionPlaceholder')}
                  multiline
                  scrollEnabled={false}
                  submitBehavior="blurAndSubmit"
                  blurOnSubmit
                  returnKeyType="done"
                  onSubmitEditing={add}
                  onContentSizeChange={(e) => setInputHeight(Math.min(LINE_HEIGHT * 2, Math.max(LINE_HEIGHT, Math.ceil(e.nativeEvent.contentSize.height))))}
                  autoFocus={adding}
                  style={{ height: inputHeight }}
                  className={cn(
                    'min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 py-0 text-[15px] leading-5 shadow-none md:text-[15px] dark:bg-transparent focus-visible:ring-0',
                    Platform.select({ web: 'resize-none' }),
                  )}
                />
                <Button
                  variant="ghost"
                  className={cn(TYPE_COL, 'h-auto justify-start gap-1 px-0 py-0 has-[>svg]:px-0 sm:h-auto web:hover:bg-transparent')}
                  accessibilityLabel={`${t('habit.typeLabel')}: ${typeText(type, unit)}`}
                  onPress={() => setTypeOverride(type === 'yesno' ? 'number' : 'yesno')}>
                  <Text className="shrink text-sm font-normal" numberOfLines={1}>
                    {typeText(type, unit)}
                  </Text>
                  <Icon as={ChevronsUpDown} className="text-muted-foreground size-3" />
                </Button>
                <View className={cn(ACTION_COL, 'items-end')}>
                  <Button
                    variant="link"
                    className="h-auto px-0 py-0"
                    accessibilityLabel={t('habit.addQuestion')}
                    disabled={!text.trim()}
                    onPress={add}>
                    <Text className="text-foreground text-sm font-bold">{t('common.add')}</Text>
                  </Button>
                </View>
              </View>
            </>
          ) : null}

          {questions.map((q, i) => (
            <DraggableRow
              key={q.id}
              separator
              active={drag?.id === q.id}
              dragging={drag !== null}
              shift={drag?.id === q.id ? 0 : shiftOf(i)}
              onLayout={(e) => {
                heights.current[q.id] = e.nativeEvent.layout.height;
              }}
              onDragStart={() => startDrag(q.id, i)}
              onDragMove={(dy) => moveDrag(q.id, dy)}
              onDragEnd={endDrag}
              handleLabel={`${t('habit.reorder')}: ${q.text}`}
              accessibilityActions={[
                { name: 'moveUp', label: t('habit.moveUp') },
                { name: 'moveDown', label: t('habit.moveDown') },
              ]}
              onAccessibilityAction={(name) => {
                const to = name === 'moveUp' ? i - 1 : i + 1;
                if (to >= 0 && to < questions.length) moveQuestion(habit.id, q.id, to);
              }}>
              {/* 질문이 길면 줄을 바꿔요 (답 형식 칸은 그대로 보여요) */}
              <Text className="min-w-0 flex-1 text-[15px]">{q.text}</Text>
              <Text className={cn(TYPE_COL, 'text-muted-foreground text-sm')} numberOfLines={2}>
                {typeText(q.type, q.unit)}
              </Text>
              <View className={cn(ACTION_COL, 'items-end')}>
                <ConfirmDelete description={q.text} onConfirm={() => removeQuestion(habit.id, q.id)}>
                  <Button variant="link" className="h-auto px-0 py-0">
                    <Text className="text-muted-foreground text-sm">{t('habit.remove')}</Text>
                  </Button>
                </ConfirmDelete>
              </View>
            </DraggableRow>
          ))}
        </View>
      ) : null}

      {full ? (
        <Text variant="muted" className="text-xs">
          {t('habit.limit', { count: QUESTION_MAX })}
        </Text>
      ) : null}
    </View>
  );
}
