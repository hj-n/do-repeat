import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { finishOnboarding } from '@/features/onboarding/finish';
import { isCategoryId } from '@/lib/categories';
import { habitTitle, isPresetId } from '@/lib/habits';
import { useAppStore } from '@/store/app-store';

/** 온보딩 2단계: 확인하고 시작. 인증은 사진이 기본이고, 장소는 나중에 반복 자세히에서 더해요 */
export default function ReadyScreen() {
  const { t } = useTranslation();
  const { preset, custom, category } = useLocalSearchParams<{ preset?: string; custom?: string; category?: string }>();
  const addHabit = useAppStore((s) => s.addHabit);
  const draft = {
    preset: isPresetId(preset) ? preset : undefined,
    customTitle: custom,
    category: isCategoryId(category) ? category : undefined,
  };

  const start = () => {
    addHabit({ ...draft, method: 'photo' });
    finishOnboarding();
  };

  return (
    <Screen
      footer={
        <Button size="lg" onPress={start}>
          <Text>{t('common.start')}</Text>
        </Button>
      }>
      <StepHeader step={2} total={2} />
      <View className="gap-2 pt-4">
        <Text className="text-2xl font-bold tracking-tight">{t('onboarding.ready.title')}</Text>
        <Text className="text-muted-foreground">{t('onboarding.ready.subtitle')}</Text>
      </View>
      <View className="gap-1 pt-6">
        <Text className="text-4xl font-extrabold tracking-tight">{habitTitle(draft, t)}</Text>
        <Text className="text-muted-foreground">{t('onboarding.ready.how')}</Text>
      </View>
    </Screen>
  );
}
