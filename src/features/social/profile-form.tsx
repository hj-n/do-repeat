import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { SAMPLE_PEOPLE } from '@/data/sample-people';
import { NoteInput } from '@/features/check-in/note-input';
import { pickProfilePhoto } from '@/lib/photo';
import { cn } from '@/lib/utils';
import { BIO_MAX, useAppStore } from '@/store/app-store';

import { UserAvatar } from './user-avatar';

const USERNAME = /^[a-z0-9._]{3,20}$/;

/** 프로필 고치기 상태: 사진, 이름, @아이디, 소개. save()는 아이디가 올바를 때만 저장하고 true */
export function useProfileForm() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [photoError, setPhotoError] = useState(false);

  const clean = username.trim().toLowerCase();
  const error = !USERNAME.test(clean)
    ? t('editProfile.usernameInvalid')
    : SAMPLE_PEOPLE.some((p) => p.username === clean)
      ? t('editProfile.usernameTaken')
      : null;

  const choosePhoto = async () => {
    const result = await pickProfilePhoto();
    if (result.ok) {
      setAvatarUri(result.uri);
      setPhotoError(false);
    } else if (result.reason !== 'canceled') {
      setPhotoError(true);
    }
  };

  const save = () => {
    if (error) return false;
    updateProfile({ displayName: displayName.trim(), username: clean, avatarUri, bio: bio.trim() || undefined });
    return true;
  };

  return {
    fallbackName: profile.username,
    displayName,
    setDisplayName,
    username,
    setUsername,
    avatarUri,
    setAvatarUri,
    bio,
    setBio,
    photoError,
    choosePhoto,
    error,
    save,
  };
}

/** 프로필 칸들: 사진, 이름, @아이디, 소개 (프로필 편집과 처음 시작에서 같이 써요) */
export function ProfileFields({ form }: { form: ReturnType<typeof useProfileForm> }) {
  const { t } = useTranslation();
  return (
    <>
      <View className="flex-row items-center gap-4">
        <UserAvatar name={form.displayName || form.fallbackName} uri={form.avatarUri} className="size-20" textClassName="text-3xl" />
        <View className="items-start gap-1">
          <Button variant="link" className="h-auto px-0" onPress={form.choosePhoto}>
            <Text>{form.avatarUri ? t('editProfile.changePhoto') : t('editProfile.addPhoto')}</Text>
          </Button>
          {form.avatarUri ? (
            <Button variant="link" className="h-auto px-0" onPress={() => form.setAvatarUri(undefined)}>
              <Text className="text-muted-foreground">{t('editProfile.removePhoto')}</Text>
            </Button>
          ) : null}
          {form.photoError ? <Text className="text-muted-foreground text-xs">{t('checkIn.photoError')}</Text> : null}
        </View>
      </View>
      <View className="gap-2">
        <Label nativeID="display-name">{t('editProfile.displayName')}</Label>
        <Input
          aria-labelledby="display-name"
          accessibilityLabel={t('editProfile.displayName')}
          value={form.displayName}
          onChangeText={form.setDisplayName}
          placeholder={form.fallbackName}
          maxLength={30}
        />
      </View>
      <View className="gap-2">
        <Label nativeID="username">{t('editProfile.username')}</Label>
        <Input
          aria-labelledby="username"
          accessibilityLabel={t('editProfile.username')}
          aria-invalid={!!form.error}
          value={form.username}
          onChangeText={form.setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
        />
        <Text className={cn('text-xs', form.error ? 'text-foreground font-medium' : 'text-muted-foreground')}>
          {form.error ?? t('editProfile.usernameHint')}
        </Text>
      </View>
      <NoteInput
        label={t('editProfile.bio')}
        value={form.bio}
        onChangeText={form.setBio}
        placeholder={t('editProfile.bioPlaceholder')}
        max={BIO_MAX}
      />
    </>
  );
}
