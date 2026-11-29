import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { SAMPLE_PEOPLE } from '@/data/sample-people';
import { NoteInput } from '@/features/check-in/note-input';
import { UserAvatar } from '@/features/social/user-avatar';
import { pickProfilePhoto } from '@/lib/photo';
import { cn } from '@/lib/utils';
import { BIO_MAX, useAppStore } from '@/store/app-store';

const USERNAME = /^[a-z0-9._]{3,20}$/;

/** 프로필 편집: 이름과 @아이디 */
export default function ProfileEditScreen() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [photoError, setPhotoError] = useState(false);

  const choosePhoto = async () => {
    const result = await pickProfilePhoto();
    if (result.ok) {
      setAvatarUri(result.uri);
      setPhotoError(false);
    } else if (result.reason !== 'canceled') {
      setPhotoError(true);
    }
  };

  const clean = username.trim().toLowerCase();
  const error = !USERNAME.test(clean)
    ? t('editProfile.usernameInvalid')
    : SAMPLE_PEOPLE.some((p) => p.username === clean)
      ? t('editProfile.usernameTaken')
      : null;

  const save = () => {
    if (error) return;
    updateProfile({ displayName: displayName.trim(), username: clean, avatarUri, bio: bio.trim() || undefined });
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen
      footer={
        <Button size="lg" disabled={!!error} onPress={save}>
          <Text>{t('editProfile.save')}</Text>
        </Button>
      }>
      <TopBar title={t('editProfile.title')} fallback="/profile" />
      <View className="flex-row items-center gap-4">
        <UserAvatar name={displayName || profile.username} uri={avatarUri} className="size-20" textClassName="text-3xl" />
        <View className="items-start gap-1">
          <Button variant="link" className="h-auto px-0" onPress={choosePhoto}>
            <Text>{avatarUri ? t('editProfile.changePhoto') : t('editProfile.addPhoto')}</Text>
          </Button>
          {avatarUri ? (
            <Button variant="link" className="h-auto px-0" onPress={() => setAvatarUri(undefined)}>
              <Text className="text-muted-foreground">{t('editProfile.removePhoto')}</Text>
            </Button>
          ) : null}
          {photoError ? <Text className="text-destructive text-xs">{t('checkIn.photoError')}</Text> : null}
        </View>
      </View>
      <View className="gap-2">
        <Label nativeID="display-name">{t('editProfile.displayName')}</Label>
        <Input
          aria-labelledby="display-name"
          accessibilityLabel={t('editProfile.displayName')}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder={profile.username}
          maxLength={30}
        />
      </View>
      <View className="gap-2">
        <Label nativeID="username">{t('editProfile.username')}</Label>
        <Input
          aria-labelledby="username"
          accessibilityLabel={t('editProfile.username')}
          aria-invalid={!!error}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
        />
        <Text className={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>
          {error ?? t('editProfile.usernameHint')}
        </Text>
      </View>
      <NoteInput
        label={t('editProfile.bio')}
        value={bio}
        onChangeText={setBio}
        placeholder={t('editProfile.bioPlaceholder')}
        max={BIO_MAX}
      />
    </Screen>
  );
}
