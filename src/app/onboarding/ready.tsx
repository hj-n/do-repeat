import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { defaultCover } from '@/data/sample-photos';
import { useAccount } from '@/features/account/account';
import { CoverPicker } from '@/features/habits/cover-picker';
import { HabitCover } from '@/features/habits/habit-cover';
import { PlacePicker } from '@/features/habits/place-changer';
import { finishOnboarding } from '@/features/onboarding/finish';
import { habitCategory, isCategoryId } from '@/lib/categories';
import { habitTitle, isPresetId } from '@/lib/habits';
import { useAppStore, type Place } from '@/store/app-store';

/**
 * 온보딩 2단계: 장소(선택)와 대표 사진을 정하고 시작 (처음이면 다음은 프로필).
 * 대표 사진은 앨범에서 고르거나, 준비된 그림 중에서 골라요 (처음엔 분류에 맞는 그림).
 * 장소가 있으면 그곳에선 위치로, 아니면 사진으로 인증해요. 둘 다 나중에 반복 자세히 > 설정에서 바꿀 수 있어요.
 */
export default function ReadyScreen() {
  const { t } = useTranslation();
  const { preset, custom, category } = useLocalSearchParams<{ preset?: string; custom?: string; category?: string }>();
  const addHabit = useAppStore((s) => s.addHabit);
  // 처음 시작이면 다음 단계에서 프로필을 정해요 (홈에서 "추가"로 들어오면 여기서 끝)
  // (로그인했는데 서버에 프로필이 없을 때도)
  const [firstTime] = useState(
    () => useAppStore.getState().habits.length === 0 || useAccount.getState().status === 'needsProfile',
  );
  const draft = {
    preset: isPresetId(preset) ? preset : undefined,
    customTitle: custom,
    category: isCategoryId(category) ? category : undefined,
  };
  const [cover, setCover] = useState(() => defaultCover(habitCategory(draft)));
  const [place, setPlace] = useState<Place | undefined>(undefined);

  const start = () => {
    addHabit({ ...draft, method: place ? 'location' : 'photo', place, cover });
    // 반복은 이미 만들었으니, 프로필 단계에서 뒤로 와 또 만들지 않게 바꿔 끼워요
    if (firstTime) router.replace('/onboarding/profile');
    else finishOnboarding();
  };

  return (
    <Screen
      footer={
        <Button size="lg" onPress={start}>
          <Text>{firstTime ? t('common.next') : t('common.start')}</Text>
        </Button>
      }>
      <StepHeader step={2} total={firstTime ? 3 : 2} />

      {/* 미리보기: 대표 사진 + 이름 */}
      <View className="flex-row items-center gap-4 pt-4">
        <HabitCover uri={cover} className="size-20 rounded-2xl" />
        <Text className="flex-1 text-3xl font-extrabold tracking-tight" numberOfLines={2}>
          {habitTitle(draft, t)}
        </Text>
      </View>

      <View className="gap-8 pt-2">
        <PlacePicker place={place} onSave={setPlace} onRemove={() => setPlace(undefined)} />
        <CoverPicker value={cover} onChange={setCover} />
      </View>
    </Screen>
  );
}
