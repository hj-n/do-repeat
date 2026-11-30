import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Linking, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { habitTitle } from '@/lib/habits';
import { Camera } from '@/lib/icons';
import { takeCheckInPhoto, usesFilePicker } from '@/lib/photo';
import { summarizeStreak } from '@/lib/streak';
import { NOTE_MAX, useAppStore, useStreak, type Habit } from '@/store/app-store';

import { NoteInput } from './note-input';
import { Notice } from './notice';
import { SuccessView } from './success-view';

/**
 * 사진 인증: 그 자리에서 찍고 → 확인하고 → 인증.
 * insteadOfLocation: 위치 반복인데 장소에 못 간 날 (그날 기록은 사진 인증으로 남아요)
 */
export function PhotoCheckIn({ habit, insteadOfLocation = false }: { habit: Habit; insteadOfLocation?: boolean }) {
  const { t } = useTranslation();
  const checkIn = useAppStore((s) => s.checkIn);
  const streak = useStreak(habit.id);
  // 화면을 열 때 이미 인증했는지 (이 화면에서 인증하면 바뀌지 않도록 처음 값만 기억)
  const [alreadyDone] = useState(streak.doneToday);
  const [photo, setPhoto] = useState<string | null>(null);
  const [problem, setProblem] = useState<'denied' | 'error' | null>(null);
  const [note, setNote] = useState('');
  const [done, setDone] = useState<{ streak: number; total: number; checkInId?: string } | null>(null);

  const shoot = async () => {
    const result = await takeCheckInPhoto();
    if (result.ok) {
      setPhoto(result.uri);
      setProblem(null);
    } else if (result.reason !== 'canceled') {
      setProblem(result.reason);
    }
  };

  const submit = () => {
    if (!photo) return;
    const entry = checkIn(habit.id, { photoUri: photo, note, method: insteadOfLocation ? 'photo' : undefined });
    const days = useAppStore
      .getState()
      .checkIns.filter((c) => c.habitId === habit.id)
      .map((c) => c.day);
    const summary = summarizeStreak(days);
    setDone({ streak: summary.current, total: summary.total, checkInId: entry?.id });
  };

  if (alreadyDone) {
    return <SuccessView habitId={habit.id} habitName={habitTitle(habit, t)} streak={streak.current} total={streak.total} already />;
  }
  if (done !== null) {
    return (
      <SuccessView
        habitId={habit.id}
        habitName={habitTitle(habit, t)}
        streak={done.streak}
        total={done.total}
        checkInId={done.checkInId}
      />
    );
  }

  return (
    <View className="flex-1 gap-6 pt-4">
      {photo ? (
        <Image source={{ uri: photo }} className="aspect-[3/4] w-full rounded-xl" accessibilityIgnoresInvertColors />
      ) : (
        // 사진 찍기 전: 카메라 그림과 한 줄 안내를 가운데에
        <View className="items-center gap-3 py-16">
          <Icon as={Camera} className="text-muted-foreground size-9" strokeWidth={1.5} />
          <Text className="text-muted-foreground text-center">{t('checkIn.photoHint')}</Text>
        </View>
      )}

      {problem === 'denied' ? (
        <Notice title={t('checkIn.cameraDeniedTitle')} body={t('checkIn.cameraDenied')}>
          <Button variant="link" className="self-start px-0" onPress={() => Linking.openSettings()}>
            <Text>{t('common.openSettings')}</Text>
          </Button>
        </Notice>
      ) : null}
      {problem === 'error' ? <Notice title={t('checkIn.photoTitle')} body={t('checkIn.photoError')} /> : null}

      {photo ? (
        <NoteInput label={t('note.label')} value={note} onChangeText={setNote} placeholder={t('note.placeholder')} max={NOTE_MAX} />
      ) : null}

      <View className="gap-2">
        {photo ? (
          <>
            <Button size="lg" onPress={submit}>
              <Text>{t('checkIn.usePhoto')}</Text>
            </Button>
            <Button variant="link" onPress={shoot}>
              <Text>{t('checkIn.retake')}</Text>
            </Button>
          </>
        ) : (
          <Button size="lg" onPress={shoot}>
            <Text>{usesFilePicker ? t('checkIn.choosePhoto') : t('checkIn.takePhoto')}</Text>
          </Button>
        )}
      </View>
    </View>
  );
}
