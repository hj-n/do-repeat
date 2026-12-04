import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ProfileFields, useProfileForm } from '@/features/social/profile-form';

/** 프로필 편집: 사진, 이름, @아이디, 소개 */
export default function ProfileEditScreen() {
  const { t } = useTranslation();
  const form = useProfileForm();

  const save = () => {
    if (!form.save()) return;
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen
      footer={
        <Button size="lg" disabled={!!form.error} onPress={save}>
          <Text>{t('editProfile.save')}</Text>
        </Button>
      }>
      <TopBar title={t('editProfile.title')} fallback="/profile" />
      <ProfileFields form={form} />
    </Screen>
  );
}
