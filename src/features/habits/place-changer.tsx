import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { DEFAULT_RADIUS } from '@/lib/habits';
import { describePlace, getCurrentPosition } from '@/lib/location';
import type { Coordinates } from '@/lib/geo';
import type { PlaceInfo } from '@/lib/location-types';
import { useAppStore, type Habit } from '@/store/app-store';

type Step =
  | { kind: 'idle' }
  | { kind: 'locating' }
  | { kind: 'found'; coords: Coordinates; info: PlaceInfo | null }
  | { kind: 'problem'; reason: 'denied' | 'unavailable' | 'mocked' };

/**
 * 반복 자세히 > 장소 (선택).
 * 없으면 [추가], 있으면 이름·주소와 [수정] [삭제] (삭제는 한 번 물어봐요).
 * 추가·수정은 지금 있는 곳을 찾아 보여주고 [저장] [취소] (연속과 총 횟수는 그대로).
 */
export function PlaceChanger({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const setHabitPlace = useAppStore((s) => s.setHabitPlace);
  const removeHabitPlace = useAppStore((s) => s.removeHabitPlace);
  const [step, setStep] = useState<Step>({ kind: 'idle' });
  const place = habit.place;

  const locate = async () => {
    setStep({ kind: 'locating' });
    const result = await getCurrentPosition('register');
    if (!result.ok) return setStep({ kind: 'problem', reason: result.reason });
    if (result.mocked) return setStep({ kind: 'problem', reason: 'mocked' });
    const info = await describePlace(result.coords);
    setStep({ kind: 'found', coords: result.coords, info });
  };

  const apply = (coords: Coordinates, info: PlaceInfo | null) => {
    setHabitPlace(habit.id, {
      name: info?.name || t('onboarding.place.defaultName'),
      latitude: coords.latitude,
      longitude: coords.longitude,
      radius: place?.radius ?? DEFAULT_RADIUS,
      address: info?.address,
    });
    setStep({ kind: 'idle' });
  };

  const remove = () => {
    removeHabitPlace(habit.id);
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

  return (
    <View className="gap-2">
      {shown ? (
        <View>
          <Text className="font-semibold">{shown.name}</Text>
          {shown.address ? <Text className="text-muted-foreground text-sm">{shown.address}</Text> : null}
        </View>
      ) : null}

      {step.kind === 'found' ? (
        <View className="flex-row gap-2 pt-1">
          {/* 설정 같은 화면이라 색 없이 검정 */}
          <Button size="sm" className="bg-foreground rounded-full px-4" onPress={() => apply(step.coords, step.info)}>
            <Text className="text-background">{t('common.save')}</Text>
          </Button>
          <Button size="sm" variant="ghost" className="rounded-full px-4" onPress={() => setStep({ kind: 'idle' })}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </View>
      ) : step.kind === 'locating' ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" colorClassName="accent-muted-foreground" />
          <Text className="text-muted-foreground text-sm">{t('onboarding.place.locating')}</Text>
        </View>
      ) : (
        <View className="items-start gap-1">
          <View className="flex-row flex-wrap gap-x-5">
            {/* 화면에는 "수정", 읽어주기에는 "장소 수정" */}
            <Button
              variant="link"
              className="h-auto px-0 py-1"
              accessibilityLabel={place ? t('habit.editPlace') : t('habit.addPlace')}
              onPress={locate}>
              <Text className="text-foreground">{place ? t('common.edit') : t('common.add')}</Text>
            </Button>
            {place ? (
              <ConfirmDelete description={place.name} onConfirm={remove}>
                <Button variant="link" className="h-auto px-0 py-1" accessibilityLabel={t('habit.deletePlace')}>
                  <Text className="text-muted-foreground">{t('common.delete')}</Text>
                </Button>
              </ConfirmDelete>
            ) : null}
          </View>
          {note ? <Text className="text-muted-foreground text-sm">{note}</Text> : null}
        </View>
      )}
    </View>
  );
}
