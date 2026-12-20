import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ProfileFields, useProfileForm } from '@/features/social/profile-form';

/** 프로필 편집: 사진, 이름, @아이디, 소개 */
export default function ProfileEditScreen() {
  const { t } = useTranslation();
  const form = useProfileForm();

  const save = async () => {
    if (!(await form.save())) return;
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen
      footer={
        <View className="gap-2">
          {form.saveError ? <Text className="text-muted-foreground text-center text-sm">{form.saveError}</Text> : null}
          <Button size="lg" disabled={!!form.error || form.saving} onPress={save}>
            <Text>{t('editProfile.save')}</Text>
          </Button>
        </View>
      }>
      <TopBar title={t('editProfile.title')} fallback="/profile" />
      <ProfileFields form={form} />
    </Screen>
  );
}
