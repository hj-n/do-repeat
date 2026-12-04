import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { SectionHeader } from '@/components/section-header';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { DEFAULT_RADIUS } from '@/lib/habits';
import { describePlace, getCurrentPosition } from '@/lib/location';
import type { Coordinates } from '@/lib/geo';
import type { PlaceInfo } from '@/lib/location-types';
import { useAppStore, type Habit, type Place } from '@/store/app-store';

type Step =
  | { kind: 'idle' }
  | { kind: 'locating' }
  | { kind: 'found'; coords: Coordinates; info: PlaceInfo | null }
  | { kind: 'problem'; reason: 'denied' | 'unavailable' | 'mocked' };

/** 반복 자세히 > 설정 > 장소: 바로 저장돼요 */
export function PlaceChanger({ habit }: { habit: Habit }) {
  const setHabitPlace = useAppStore((s) => s.setHabitPlace);
  const removeHabitPlace = useAppStore((s) => s.removeHabitPlace);
  return (
    <PlacePicker
      place={habit.place}
      onSave={(place) => setHabitPlace(habit.id, place)}
      onRemove={() => removeHabitPlace(habit.id)}
    />
  );
}

/**
 * 장소 (선택). 제목 줄까지 그려요. 반복 자세히와 시작 2단계에서 같이 써요.
 * 없으면 제목 오른쪽에 [추가], 있으면 이름·주소 한 줄 오른쪽에 [수정] [삭제] (삭제는 한 번 물어봐요).
 * 추가·수정은 지금 있는 곳을 찾아 보여주고 오른쪽에 [취소] [저장] (연속과 총 횟수는 그대로).
 */
export function PlacePicker({
  place,
  onSave,
  onRemove,
}: {
  place?: Place;
  onSave: (place: Place) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>({ kind: 'idle' });

  const locate = async () => {
    setStep({ kind: 'locating' });
    const result = await getCurrentPosition('register');
    if (!result.ok) return setStep({ kind: 'problem', reason: result.reason });
    if (result.mocked) return setStep({ kind: 'problem', reason: 'mocked' });
    const info = await describePlace(result.coords);
    setStep({ kind: 'found', coords: result.coords, info });
  };

  const apply = (coords: Coordinates, info: PlaceInfo | null) => {
    onSave({
      name: info?.name || t('onboarding.place.defaultName'),
      latitude: coords.latitude,
      longitude: coords.longitude,
      radius: place?.radius ?? DEFAULT_RADIUS,
      address: info?.address,
    });
    setStep({ kind: 'idle' });
  };

  const remove = () => {
    onRemove();
    setStep({ kind: 'idle' });
  };

  const note =
    step.kind === 'problem'
      ? step.reason === 'denied'
        ? t('checkIn.deniedTitle')
        : step.reason === 'mocked'
          ? t('checkIn.mockedTitle')
          : t('checkIn.unavailableTitle')
      : null;

  // 찾은 곳이 있으면 그곳을, 아니면 지금 장소를 보여줘요
  const shown =
    step.kind === 'found'
      ? { name: step.info?.name || t('onboarding.place.defaultName'), address: step.info?.address }
      : place;
  const busy = step.kind === 'locating' || step.kind === 'found';

  return (
    <View className="gap-2">
      <SectionHeader
        title={t('habit.place')}
        optional
        action={
          !place && !busy ? (
            <Button variant="link" className="h-auto px-0 py-0" accessibilityLabel={t('habit.addPlace')} onPress={locate}>
              <Text className="text-foreground text-sm">{t('common.add')}</Text>
            </Button>
          ) : null
        }
      />

      {/* 한 줄: 왼쪽에 이름·주소, 오른쪽에 버튼 */}
      {shown ? (
        <View className="flex-row items-center gap-3">
          <View className="min-w-0 flex-1">
            <Text className="font-semibold" numberOfLines={1}>
              {shown.name}
            </Text>
            {shown.address ? (
              <Text className="text-muted-foreground text-sm" numberOfLines={1}>
                {shown.address}
              </Text>
            ) : null}
          </View>
          {step.kind === 'found' ? (
            <View className="flex-row items-center gap-1">
              <Button variant="ghost" size="sm" className="px-3" onPress={() => setStep({ kind: 'idle' })}>
                <Text className="text-muted-foreground">{t('common.cancel')}</Text>
              </Button>
              {/* 설정 같은 화면이라 색 없이 검정 */}
              <Button size="sm" className="bg-foreground rounded-full px-4" onPress={() => apply(step.coords, step.info)}>
                <Text className="text-background">{t('common.save')}</Text>
              </Button>
            </View>
          ) : place && step.kind !== 'locating' ? (
            <View className="flex-row items-center gap-4">
              <Button variant="link" className="h-auto px-0 py-1" accessibilityLabel={t('habit.editPlace')} onPress={locate}>
                <Text className="text-foreground text-sm">{t('common.edit')}</Text>
              </Button>
              <ConfirmDelete description={place.name} onConfirm={remove}>
                <Button variant="link" className="h-auto px-0 py-1" accessibilityLabel={t('habit.deletePlace')}>
                  <Text className="text-muted-foreground text-sm">{t('common.delete')}</Text>
                </Button>
              </ConfirmDelete>
            </View>
          ) : null}
        </View>
      ) : null}

      {step.kind === 'locating' ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" colorClassName="accent-muted-foreground" />
          <Text className="text-muted-foreground text-sm">{t('onboarding.place.locating')}</Text>
        </View>
      ) : null}
      {note ? <Text className="text-muted-foreground text-sm">{note}</Text> : null}
    </View>
  );
}
