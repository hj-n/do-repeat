import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { LanguageSwitch } from '@/components/language-switch';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Toggle } from '@/components/ui/toggle';
import { CategoryPicker } from '@/features/habits/category-picker';
import { resolveLanguage } from '@/i18n';
import { guessCategory, type CategoryId } from '@/lib/categories';
import { PRESETS, type PresetId } from '@/lib/habits';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';

/** 예시 데이터 링크는 웹 미리보기와 개발 빌드에서만 보여요 (출시 앱에는 없어요) */
const CAN_TRY_SAMPLE = __DEV__ || Platform.OS === 'web';

/** 온보딩 1단계: 무엇을 반복할지 쓰거나 예시에서 고르기 */
export default function WhatDoYouRepeat() {
  const { t } = useTranslation();
  // 예시를 누르면 그 예시(id)를 기억해요. 언어를 바꿔도 이름이 같이 바뀌게요
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [text, setText] = useState('');
  // 직접 쓴 반복의 분류: 고르지 않으면 이름으로 추천해요
  const [pickedCategory, setPickedCategory] = useState<CategoryId | null>(null);
  const hasHabits = useAppStore((s) => s.habits.length > 0);
  const language = useAppStore((s) => s.language);
  const loadSampleData = useAppStore((s) => s.loadSampleData);

  const value = preset ? t(`presets.${preset}`) : text;
  const ready = value.trim().length > 0;
  const isCustom = !preset && ready && !PRESETS.some((id) => t(`presets.${id}`) === text.trim());
  const category = pickedCategory ?? guessCategory(text);

  const next = () => {
    if (!ready) return;
    // 직접 쓴 글이 예시 이름과 같으면 예시로 저장
    const matched = preset ?? PRESETS.find((id) => t(`presets.${id}`) === text.trim());
    const params = matched ? { preset: matched } : { custom: text.trim(), category };
    router.push({ pathname: '/onboarding/ready', params });
  };

  return (
    <Screen
      footer={
        <Button size="lg" disabled={!ready} onPress={next}>
          <Text>{t('common.next')}</Text>
        </Button>
      }>
      <View className="flex-row items-center gap-4">
        <View className="flex-1">
          <StepHeader step={1} total={2} canGoBack={hasHabits} />
        </View>
        <LanguageSwitch />
      </View>

      <View className="gap-2 pt-4">
        <Text className="text-4xl font-extrabold tracking-tight">{t('onboarding.what.title')}</Text>
        <Text className="text-muted-foreground">{t('onboarding.what.subtitle')}</Text>
      </View>

      <Input
        value={value}
        onChangeText={(v) => {
          setPreset(null);
          setText(v);
          // 이름이 바뀌면 직접 고른 분류는 풀고 새 이름으로 다시 추천해요
          setPickedCategory(null);
        }}
        placeholder={t('presets.exercise')}
        accessibilityLabel={t('onboarding.what.title')}
        maxLength={30}
        returnKeyType="next"
        onSubmitEditing={next}
        className="h-12 text-lg sm:h-12"
      />

      {isCustom ? <CategoryPicker value={category} onChange={setPickedCategory} /> : null}

      <View className="gap-2">
        <Text variant="muted">{t('onboarding.what.examples')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {PRESETS.map((id) => {
            const label = t(`presets.${id}`);
            const selected = preset === id || (!preset && text.trim() === label);
            return (
              <Toggle
                key={id}
                pressed={selected}
                onPressedChange={() => {
                  setPreset(id);
                  setText('');
                  setPickedCategory(null);
                }}
                aria-label={label}
                className={cn(
                  'rounded-full px-4',
                  // hover/active colors too, so the web preview keeps the chosen chip blue under the mouse
                  selected
                    ? 'bg-primary hover:bg-primary/90 active:bg-primary/90'
                    : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/80'
                )}>
                <Text
                  className={cn(
                    // Toggle passes its own classes to the text too; keep the text background clear
                    'bg-transparent px-0 font-semibold',
                    selected ? 'text-primary-foreground' : 'text-secondary-foreground'
                  )}>
                  {label}
                </Text>
              </Toggle>
            );
          })}
        </View>
      </View>

      {CAN_TRY_SAMPLE && !hasHabits ? (
        <Button
          variant="link"
          className="h-auto self-start px-0 py-1.5"
          onPress={() => {
            loadSampleData(resolveLanguage(language));
            router.replace('/home');
          }}>
          <Text className="text-muted-foreground">{t('onboarding.what.trySample')}</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
