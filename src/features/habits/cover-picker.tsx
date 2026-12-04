import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { SectionHeader } from '@/components/section-header';
import { Icon } from '@/components/ui/icon';
import { COVER_CHOICES, isSamplePhoto, samplePhotoUri } from '@/data/sample-photos';
import { ImagePlus } from '@/lib/icons';
import { pickCoverPhoto } from '@/lib/photo';
import { cn } from '@/lib/utils';

import { HabitCover } from './habit-cover';

/**
 * 대표 사진 고르기: [앨범에서 선택] [내 사진] [준비된 그림 8개]를 옆으로.
 * 고른 것은 검정 테두리로만 표시해요 (색 없이). 시작 2단계와 반복 자세히 > 설정에서 같이 써요.
 */
export function CoverPicker({ value, onChange }: { value: string; onChange: (uri: string) => void }) {
  const { t } = useTranslation();
  // 앨범에서 고른 내 사진: 그림을 골라도 줄에 남아서 다시 고를 수 있어요
  const [ownPhoto, setOwnPhoto] = useState(() => (isSamplePhoto(value) ? null : value));

  const pick = async () => {
    const result = await pickCoverPhoto();
    if (!result.ok) return;
    setOwnPhoto(result.uri);
    onChange(result.uri);
  };

  const tiles = [...(ownPhoto ? [ownPhoto] : []), ...COVER_CHOICES.map((name) => samplePhotoUri(name))];

  return (
    <View className="gap-2">
      <SectionHeader title={t('habit.cover')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6" contentContainerClassName="gap-2 px-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('habit.coverAlbum')}
          onPress={pick}
          className="border-2 border-transparent p-0.5">
          <View className="bg-secondary size-14 items-center justify-center rounded-xl">
            <Icon as={ImagePlus} className="text-muted-foreground size-5" />
          </View>
        </Pressable>
        {tiles.map((uri, i) => {
          const selected = uri === value;
          return (
            <Pressable
              key={uri}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              accessibilityLabel={uri === ownPhoto ? t('habit.coverOwn') : t('habit.coverOption', { n: i + (ownPhoto ? 0 : 1) })}
              onPress={() => onChange(uri)}
              className={cn('rounded-2xl border-2 p-0.5', selected ? 'border-foreground' : 'border-transparent')}>
              <HabitCover uri={uri} className="size-14" />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
