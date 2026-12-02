import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { distanceInMeters, formatDistance, isWithinPlace } from '@/lib/geo';
import { habitTitle } from '@/lib/habits';
import { getCurrentPosition } from '@/lib/location';
import { summarizeStreak } from '@/lib/streak';
import { useAppStore, useStreak, type Habit } from '@/store/app-store';

import { PhotoCheckIn } from './photo-check-in';
import { PreviewPositionControl } from './preview-position-control';
import { SuccessView } from './success-view';

type Phase =
  | { kind: 'checking' }
  | { kind: 'success'; streak: number; total: number; checkInId?: string }
  | { kind: 'tooFar'; distance: number }
  | { kind: 'denied' }
  | { kind: 'mocked' }
  | { kind: 'unavailable' };

/**
 * 장소가 있는 반복: 화면을 열면 바로 현재 위치를 확인하고, 장소 반경 안이면 그 자리에서 인증돼요.
 * 장소가 아니면(멀거나 위치를 못 쓰면) 같은 화면에서 바로 사진으로 인증해요.
 */
export function LocationCheckIn({ habit }: { habit: Habit }) {
  const { t } = useTranslation();
  const checkIn = useAppStore((s) => s.checkIn);
  const streak = useStreak(habit.id);
  // 화면을 열 때 이미 인증했는지 (이 화면에서 인증하면 바뀌지 않도록 처음 값만 기억)
  const [alreadyDone] = useState(streak.doneToday);
  const [phase, setPhase] = useState<Phase>({ kind: 'checking' });

  const place = habit.place;

  /** 현재 위치를 확인하고, 장소 안이면 인증을 기록한 뒤 결과를 돌려줍니다 */
  const evaluate = useCallback(async (): Promise<Phase> => {
    if (!place) return { kind: 'unavailable' };
    const result = await getCurrentPosition('verify');
    if (!result.ok) return { kind: result.reason };
    if (result.mocked) return { kind: 'mocked' };

    const distance = distanceInMeters(result.coords, place);
    if (!isWithinPlace(distance, place.radius, result.accuracy)) {
      return { kind: 'tooFar', distance };
    }
    const entry = checkIn(habit.id, { distance: Math.round(distance) });
    const days = useAppStore
      .getState()
      .checkIns.filter((c) => c.habitId === habit.id)
      .map((c) => c.day);
    const summary = summarizeStreak(days);
    return { kind: 'success', streak: summary.current, total: summary.total, checkInId: entry?.id };
  }, [checkIn, habit.id, place]);

  // 화면을 열면 바로 위치 확인
  useEffect(() => {
    if (alreadyDone) return;
    let active = true;
    evaluate().then((next) => active && setPhase(next));
    return () => {
      active = false;
    };
  }, [alreadyDone, evaluate]);

  const retry = () => {
    setPhase({ kind: 'checking' });
    evaluate().then(setPhase);
  };

  if (alreadyDone) {
    return <SuccessView habitId={habit.id} habitName={habitTitle(habit, t)} already />;
  }
  if (phase.kind === 'success') {
    return (
      <SuccessView
        habitId={habit.id}
        habitName={habitTitle(habit, t)}
        checkInId={phase.checkInId}
        photoOptional
      />
    );
  }

  if (phase.kind === 'checking') {
    return (
      <View className="flex-1 justify-between gap-8">
        <View className="items-center gap-3 pt-24">
          <ActivityIndicator size="large" colorClassName="accent-primary" />
          <Text className="font-semibold">{t('checkIn.checking')}</Text>
          {place ? <Text className="text-muted-foreground">{place.name}</Text> : null}
        </View>
        <PreviewPositionControl />
      </View>
    );
  }

  // 장소가 아니면(멀거나, 위치를 못 쓰면) 바로 사진으로: 한 줄 안내 + 사진 인증
  const away =
    phase.kind === 'tooFar'
      ? t('checkIn.away', { distance: formatDistance(phase.distance) })
      : phase.kind === 'mocked'
        ? t('checkIn.awayMocked')
        : t('checkIn.awayNoLocation');
  return (
    <View className="flex-1 gap-2">
      <View className="flex-row flex-wrap items-center gap-x-3">
        <Text className="text-muted-foreground text-sm">{away}</Text>
        <Button variant="link" className="h-auto px-0 py-1" onPress={retry}>
          <Text className="text-sm">{t('checkIn.checkAgain')}</Text>
        </Button>
        {phase.kind === 'denied' ? (
          <Button variant="link" className="h-auto px-0 py-1" onPress={() => Linking.openSettings()}>
            <Text className="text-sm">{t('common.openSettings')}</Text>
          </Button>
        ) : null}
      </View>
      <PhotoCheckIn habit={habit} insteadOfLocation />
      <PreviewPositionControl onChange={retry} />
    </View>
  );
}
