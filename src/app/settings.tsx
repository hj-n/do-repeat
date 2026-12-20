import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { SAMPLE_FOLLOWER_IDS } from '@/data/sample-people';
import { PreviewPositionControl } from '@/features/check-in/preview-position-control';
import { signOut, useAccount } from '@/features/account/account';
import { ReminderSettings } from '@/features/reminders/reminder-settings';
import { deviceLanguage, resolveLanguage, type LanguageSetting } from '@/i18n';
import { serverEnabled, showSamples } from '@/lib/build';
import { cn } from '@/lib/utils';
import { useAppStore, type Visibility } from '@/store/app-store';

const SAMPLE_DAYS = 12;
/** 설정 한 줄: 높이 48, 왼쪽 이름 · 오른쪽 조절 */
const ROW = 'min-h-12 flex-row items-center gap-4 py-2';

/**
 * 설정: 공개, 알림, 언어, 계정(로그아웃), (미리보기에만) 개발용. 색 없이 굵기와 체크로만 표시해요.
 * 줄은 모두 같은 높이(48)와 같은 글자(shadcn Label: 14 medium), 오른쪽에 스위치·토글·라디오.
 */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const hasHabits = useAppStore((s) => s.habits.length > 0);
  const hasOutgoing = useAppStore((s) => s.social.outgoing.length > 0);
  const fillSampleHistory = useAppStore((s) => s.fillSampleHistory);
  const loadSampleData = useAppStore((s) => s.loadSampleData);
  const receiveSampleFollows = useAppStore((s) => s.receiveSampleFollows);
  const acceptOutgoingRequests = useAppStore((s) => s.acceptOutgoingRequests);
  const resetAll = useAppStore((s) => s.resetAll);
  const [done, setDone] = useState<string | null>(null);
  const provider = useAccount((s) => s.provider);

  const languages: { value: LanguageSetting; label: string }[] = [
    { value: 'system', label: t('settings.languageSystemCurrent', { language: t(`language.${deviceLanguage()}`) }) },
    { value: 'en', label: t('language.en') },
    { value: 'ko', label: t('language.ko') },
  ];
  const tools: { label: string; disabled?: boolean; run: () => void }[] = [
    // 반복 3개(운동 21일, 독서 9일(어제 놓침), 물 마시기 6일 연속)로 바꿔요. 지금 반복과 인증은 지워져요
    { label: t('settings.loadSample'), run: () => loadSampleData(resolveLanguage(language)) },
    { label: t('settings.fillSample', { count: SAMPLE_DAYS }), disabled: !hasHabits, run: () => fillSampleHistory(SAMPLE_DAYS) },
    { label: t('settings.receiveFollows'), run: () => receiveSampleFollows(SAMPLE_FOLLOWER_IDS) },
    { label: t('settings.acceptOutgoing'), disabled: !hasOutgoing, run: acceptOutgoingRequests },
  ];

  return (
    <Screen>
      <TopBar title={t('settings.title')} fallback="/profile" />

      <Section title={t('settings.privacy')}>
        <View className={ROW}>
          <View className="flex-1">
            <Label nativeID="private-account" onPress={() => updateProfile({ isPrivate: !profile.isPrivate })}>
              {t('settings.privateAccount')}
            </Label>
          </View>
          <Switch
            aria-labelledby="private-account"
            accessibilityLabel={t('settings.privateAccount')}
            checked={profile.isPrivate}
            onCheckedChange={(isPrivate) => updateProfile({ isPrivate })}
            className={cn(profile.isPrivate && 'bg-foreground')}
          />
        </View>
        {(
          [
            ['checkInVisibility', t('settings.checkInPosts')],
            ['milestoneVisibility', t('settings.milestonePosts')],
          ] as const
        ).map(([key, label]) => (
          <Fragment key={key}>
            <Separator />
            <View className={ROW}>
              <View className="flex-1">
                <Label nativeID={key}>{label}</Label>
              </View>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                aria-labelledby={key}
                accessibilityLabel={label}
                value={profile[key]}
                onValueChange={(value) => {
                  if (value === 'public' || value === 'private') updateProfile({ [key]: value as Visibility });
                }}>
                <ToggleGroupItem value="public" aria-label={t('profile.public')} isFirst>
                  <Text>{t('profile.public')}</Text>
                </ToggleGroupItem>
                <ToggleGroupItem value="private" aria-label={t('profile.private')} isLast>
                  <Text>{t('profile.private')}</Text>
                </ToggleGroupItem>
              </ToggleGroup>
            </View>
          </Fragment>
        ))}
      </Section>

      <Section title={t('settings.notifications')}>
        <ReminderSettings />
      </Section>

      <Section title={t('settings.language')}>
        <RadioGroup value={language} onValueChange={(v) => setLanguage(v as LanguageSetting)} className="gap-0">
          {languages.map((option, i) => (
            <Fragment key={option.value}>
              {i > 0 ? <Separator /> : null}
              <Pressable onPress={() => setLanguage(option.value)} className={ROW}>
                <View className="flex-1">
                  <Label
                    nativeID={`lang-${option.value}`}
                    onPress={() => setLanguage(option.value)}
                    className={cn(option.value === language && 'font-bold')}>
                    {option.label}
                  </Label>
                </View>
                <RadioGroupItem
                  value={option.value}
                  aria-labelledby={`lang-${option.value}`}
                  accessibilityLabel={option.label}
                  indicatorClassName="bg-foreground"
                />
              </Pressable>
            </Fragment>
          ))}
        </RadioGroup>
      </Section>

      {serverEnabled ? (
        <Section title={t('account.title')}>
          <View className={ROW}>
            <View className="flex-1">
              <Label>{provider === 'kakao' || provider === 'google' || provider === 'email' ? t(`account.provider.${provider}`) : ''}</Label>
            </View>
            <ConfirmDelete
              title={t('account.signOutConfirm')}
              confirmLabel={t('account.signOut')}
              onConfirm={() => {
                router.replace('/');
                void signOut();
              }}>
              <Button variant="link" className="h-auto px-0 py-2">
                <Text className="text-foreground text-sm font-medium">{t('account.signOut')}</Text>
              </Button>
            </ConfirmDelete>
          </View>
        </Section>
      ) : null}

      {/* 개발용: 미리보기에만 (실제 사용에는 없어요) */}
      {showSamples ? (
        <Section title={t('settings.devTools')}>
          <PreviewPositionControl />
          <View className="items-start gap-1 pt-3">
            {tools.map((tool) => (
              <Button
                key={tool.label}
                variant="link"
                className="h-auto px-0 py-2"
                disabled={tool.disabled}
                onPress={() => {
                  tool.run();
                  setDone(tool.label);
                }}>
                <Text className="text-foreground text-sm font-medium">{tool.label}</Text>
              </Button>
            ))}
            <ConfirmDelete
              title={t('settings.resetConfirm')}
              onConfirm={() => {
                resetAll();
                router.replace('/onboarding');
              }}>
              <Button variant="link" className="h-auto self-start px-0 py-2">
                <Text className="text-foreground text-sm font-medium">{t('settings.reset')}</Text>
              </Button>
            </ConfirmDelete>
            {done ? (
              <Text variant="muted" className="text-xs">
                {t('settings.toolDone', { tool: done })}
              </Text>
            ) : null}
          </View>
        </Section>
      ) : null}

      <Text variant="muted" className="pt-4 text-center text-xs">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
      </Text>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-1">
      <Text variant="muted" className="font-medium">
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}
