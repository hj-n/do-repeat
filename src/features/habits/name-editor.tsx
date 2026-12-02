import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { habitTitle } from '@/lib/habits';
import { HABIT_NAME_MAX, useAppStore, type Habit } from '@/store/app-store';

/**
 * 반복 이름 바꾸기 (예시로 만든 "독서"도 "소설 읽기"처럼).
 * 바꾸면 "저장"이 나타나요. 분류는 그대로예요.
 */
export function HabitNameEditor({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const renameHabit = useAppStore((s) => s.renameHabit);
  const current = habitTitle(habit, t);
  const [name, setName] = useState(current);
  const changed = name.trim().length > 0 && name.trim() !== current;

  return (
    <View className="flex-row items-center gap-3">
      <Input
        value={name}
        onChangeText={setName}
        maxLength={HABIT_NAME_MAX}
        accessibilityLabel={t('habit.name')}
        returnKeyType="done"
        onSubmitEditing={() => changed && renameHabit(habit.id, name)}
        className="flex-1"
      />
      {changed ? (
        <Button variant="link" className="h-auto px-0" onPress={() => renameHabit(habit.id, name)}>
          <Text>{t('note.save')}</Text>
        </Button>
      ) : null}
    </View>
  );
}
