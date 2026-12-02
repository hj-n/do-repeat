import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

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
  | { kind: 'problem'; reason: 'denied' | 'unavailable' | 'mocked' }
  | { kind: 'done'; message: 'added' | 'changed' | 'removed' };

/**
 * 반복 자세히 > 장소 (선택).
 * 없으면 "지금 있는 곳 추가", 있으면 이름·주소와 "여기로 바꾸기" · "장소 빼기".
 * 지금 있는 곳을 찾아 보여주고, 한 번 더 누르면 바로 적용돼요 (연속과 총 횟수는 그대로).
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
    setStep({ kind: 'done', message: place ? 'changed' : 'added' });
  };

  const remove = () => {
    removeHabitPlace(habit.id);
    setStep({ kind: 'done', message: 'removed' });
  };

  const note =
    step.kind === 'done'
      ? { added: t('habit.placeAdded'), changed: t('habit.placeChanged'), removed: t('habit.placeRemoved') }[step.message]
      : step.kind === 'problem'
        ? step.reason === 'denied'
          ? t('checkIn.deniedTitle')
          : step.reason === 'mocked'
            ? t('checkIn.mockedTitle')
            : t('checkIn.unavailableTitle')
        : null;

  return (
    <View className="gap-3">
      {place ? (
        <View>
          <Text className="font-semibold">{place.name}</Text>
          {place.address ? <Text className="text-muted-foreground text-sm">{place.address}</Text> : null}
        </View>
      ) : null}

      {step.kind === 'found' ? (
        <View className="gap-2">
          <Text className="text-muted-foreground text-sm">{place ? t('habit.switchTo') : t('habit.addTo')}</Text>
          <View>
            <Text className="font-semibold">{step.info?.name || t('onboarding.place.defaultName')}</Text>
            {step.info?.address ? <Text className="text-muted-foreground text-sm">{step.info.address}</Text> : null}
          </View>
          <View className="flex-row gap-2 pt-1">
            <Button size="sm" className="rounded-full px-4" onPress={() => apply(step.coords, step.info)}>
              <Text>{place ? t('habit.switch') : t('habit.add')}</Text>
            </Button>
            <Button size="sm" variant="ghost" className="rounded-full px-4" onPress={() => setStep({ kind: 'idle' })}>
              <Text>{t('habit.cancel')}</Text>
            </Button>
          </View>
        </View>
      ) : step.kind === 'locating' ? (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator size="small" colorClassName="accent-muted-foreground" />
          <Text className="text-muted-foreground text-sm">{t('onboarding.place.locating')}</Text>
        </View>
      ) : (
        <View className="items-start gap-1">
          <View className="flex-row flex-wrap gap-x-5">
            <Button variant="link" className="h-auto px-0 py-1" onPress={locate}>
              <Text>{place ? t('habit.changePlace') : t('habit.addPlace')}</Text>
            </Button>
            {place ? (
              <Button variant="link" className="h-auto px-0 py-1" onPress={remove}>
                <Text className="text-muted-foreground">{t('habit.removePlace')}</Text>
              </Button>
            ) : null}
          </View>
          {note ? <Text className="text-muted-foreground text-sm">{note}</Text> : null}
        </View>
      )}
    </View>
  );
}
