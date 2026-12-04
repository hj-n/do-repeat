import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { finishOnboarding } from '@/features/onboarding/finish';
import { ProfileFields, useProfileForm } from '@/features/social/profile-form';

/**
 * 처음 시작 3단계: 프로필 (사진, 이름, @아이디, 소개). 다 채워져 있어서 바로 시작해도 돼요.
 * 반복은 2단계에서 이미 만들어서 뒤로 가기는 없어요. 나중에 프로필 > 편집에서 바꿔요.
 */
export default function OnboardingProfileScreen() {
  const { t } = useTranslation();
  const form = useProfileForm();

  const start = () => {
    if (form.save()) finishOnboarding();
  };

  return (
    <Screen
      footer={
        <Button size="lg" disabled={!!form.error} onPress={start}>
          <Text>{t('common.start')}</Text>
        </Button>
      }>
      <StepHeader step={3} total={3} canGoBack={false} />
      <View className="pt-4">
        <Text className="text-4xl font-extrabold tracking-tight">{t('onboarding.profile.title')}</Text>
      </View>
      <ProfileFields form={form} />
    </Screen>
  );
}
