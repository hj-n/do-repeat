import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { SAMPLE_PEOPLE } from '@/data/sample-people';
import { isUsernameTaken, saveProfileToServer } from '@/features/account/account';
import { NoteInput } from '@/features/check-in/note-input';
import { serverEnabled } from '@/lib/build';
import { pickProfilePhoto } from '@/lib/photo';
import { BIO_MAX, useAppStore } from '@/store/app-store';

import { UserAvatar } from './user-avatar';

const USERNAME = /^[a-z0-9._]{3,20}$/;

/**
 * 프로필 고치기 상태: 사진, 이름, @아이디, 소개. 이름과 아이디는 따로 정해요.
 * - 이름: 꼭 써야 해요 (다른 사람과 같아도 돼요)
 * - 아이디: 영문 소문자·숫자·._ 3~20자, 모든 사용자 중에 하나뿐이어야 해요
 *   (서버에서 쓰면서 확인하고, 저장할 때 한 번 더 확인해요. 미리보기는 예시 사람들과만 비교)
 * 칸 아래 설명은 두지 않고, 틀렸을 때만 짧게 알려줘요 (이름은 한 번 고친 뒤부터).
 * save()는 둘 다 올바를 때만 저장하고 true (서버를 쓰면 서버에 저장한 뒤)
 */
export function useProfileForm() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [photoError, setPhotoError] = useState(false);
  // 처음부터 "이름 필요"를 띄우지 않게, 이름 칸을 한 번 고친 뒤부터 알려줘요 (버튼은 그전에도 꺼져 있어요)
  const [nameTouched, setNameTouched] = useState(false);
  // 서버에서 이미 쓰는 아이디 (확인한 아이디들)
  const [taken, setTaken] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const clean = username.trim().toLowerCase();
  const validFormat = USERNAME.test(clean);
  const usernameError = !validFormat
    ? t('editProfile.usernameInvalid')
    : SAMPLE_PEOPLE.some((p) => p.username === clean) || taken.includes(clean)
      ? t('editProfile.usernameTaken')
      : null;
  const nameError = displayName.trim() ? null : t('editProfile.nameRequired');
  const error = nameError ?? usernameError;

  // 쓰는 동안 서버에서 겹치는지 확인 (잠깐 멈추면)
  useEffect(() => {
    if (!serverEnabled || !validFormat || clean === profile.username) return;
    let live = true;
    const timer = setTimeout(async () => {
      if (live && (await isUsernameTaken(clean))) setTaken((list) => (list.includes(clean) ? list : [...list, clean]));
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [clean, validFormat, profile.username]);

  const choosePhoto = async () => {
    const result = await pickProfilePhoto();
    if (result.ok) {
      setAvatarUri(result.uri);
      setPhotoError(false);
    } else if (result.reason !== 'canceled') {
      setPhotoError(true);
    }
  };

  const save = async (): Promise<boolean> => {
    if (error || saving) return false;
    const next = { displayName: displayName.trim(), username: clean, avatarUri, bio: bio.trim() || undefined };
    if (!serverEnabled) {
      updateProfile(next);
      return true;
    }
    setSaving(true);
    setSaveFailed(false);
    const result = await saveProfileToServer({ ...useAppStore.getState().profile, ...next });
    setSaving(false);
    if (result === 'taken') setTaken((list) => [...list, clean]);
    if (result === 'failed') setSaveFailed(true);
    return result === 'ok';
  };

  return {
    fallbackName: profile.username,
    displayName,
    setDisplayName: (value: string) => {
      setDisplayName(value);
      setNameTouched(true);
    },
    username,
    setUsername,
    avatarUri,
    setAvatarUri,
    bio,
    setBio,
    photoError,
    choosePhoto,
    error,
    nameError: nameTouched ? nameError : null,
    usernameError,
    saving,
    /** 서버 저장 실패 (연결 등) */
    saveError: saveFailed ? t('account.saveFailed') : null,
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
          placeholder={t('editProfile.displayName')}
          maxLength={30}
        />
        {form.nameError ? <FieldMessage>{form.nameError}</FieldMessage> : null}
      </View>
      <View className="gap-2">
        <Label nativeID="username">{t('editProfile.username')}</Label>
        <Input
          aria-labelledby="username"
          accessibilityLabel={t('editProfile.username')}
          aria-invalid={!!form.usernameError}
          value={form.username}
          onChangeText={form.setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
        />
        {form.usernameError ? <FieldMessage>{form.usernameError}</FieldMessage> : null}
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

/** 칸 아래 틀렸을 때 한 줄 (shadcn FormMessage처럼 작게, 색은 빨강 대신 검정) */
function FieldMessage({ children }: { children: string }) {
  return <Text className="text-foreground text-sm font-medium">{children}</Text>;
}
