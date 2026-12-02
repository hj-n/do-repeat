import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Input } from '@/components/ui/input';
import { habitTitle } from '@/lib/habits';
import { cn } from '@/lib/utils';
import { HABIT_NAME_MAX, useAppStore, type Habit } from '@/store/app-store';

/**
 * 반복 자세히의 제목: 누르면 바로 고칠 수 있어요 (예시로 만든 "독서"도 "소설 읽기"처럼).
 * 다 쓰고 나오거나 완료를 누르면 저장, 비우면 원래 이름으로 돌아가요. 분류는 그대로예요.
 */
export function HabitTitleInput({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const renameHabit = useAppStore((s) => s.renameHabit);
  const current = habitTitle(habit, t);
  const [name, setName] = useState(current);
  const [focused, setFocused] = useState(false);

  const save = () => {
    const next = name.trim();
    if (!next) return setName(current);
    if (next !== current) renameHabit(habit.id, next);
    setName(next);
  };

  return (
    <Input
      value={name}
      onChangeText={setName}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        save();
      }}
      onSubmitEditing={save}
      maxLength={HABIT_NAME_MAX}
      accessibilityLabel={t('habit.name')}
      returnKeyType="done"
      selectTextOnFocus
      // 평소에는 그냥 제목처럼, 고치는 동안에만 아래에 옅은 밑줄
      className={cn(
        'h-8 rounded-none border-0 border-b bg-transparent px-0 py-0 text-center text-base font-semibold shadow-none sm:h-8 md:text-base dark:bg-transparent',
        'focus-visible:border-border focus-visible:ring-0',
        focused ? 'border-border' : 'border-transparent',
      )}
    />
  );
}
