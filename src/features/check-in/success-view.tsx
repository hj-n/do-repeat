import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Image, Linking, StyleSheet, View } from 'react-native';

import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { useTheme } from '@/hooks/use-theme';
import { Plus } from '@/lib/icons';
import { AnswerFields } from '@/features/questions/answer-fields';
import { takeCheckInPhoto } from '@/lib/photo';
import { toDateKey } from '@/lib/streak';
import { NOTE_MAX, useAppStore, useHabit, useStreak } from '@/store/app-store';

import { BridgeOffer } from './bridge-offer';

import { NoteInput } from './note-input';
import { Notice } from './notice';

type SuccessViewProps = {
  habitId: string;
  habitName: string;
  /** true면 "오늘은 이미 했어요" */
  already?: boolean;
  /** 방금 만든 인증 id. 있으면 한마디(와 사진)를 남기거나 고칠 수 있어요 */
  checkInId?: string;
  /** 위치 인증: 사진은 선택이라 붙이고 뗄 수 있어요 */
  photoOptional?: boolean;
};

/** 인증 성공: N일 연속 도장이 찍히는 화면 */
export function SuccessView({ habitId, habitName, already, checkInId, photoOptional }: SuccessViewProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const questions = useHabit(habitId)?.questions ?? [];
  // 도장 숫자는 저장된 기록에서 바로 읽어요 (광고로 이어가면 곧바로 바뀌게)
  const { current: streak, total } = useStreak(habitId);
  // 다시 시작한 날은 "1 일 연속" 대신 "48 번째"
  const restart = streak <= 1 && total > 1;
  const stampNumber = restart ? total : streak;
  const stampUnit = restart ? t('streak.nth') : t('streak.unit');
  const [scale] = useState(() => new Animated.Value(already ? 1 : 1.5));
  const [opacity] = useState(() => new Animated.Value(already ? 0.94 : 0));

  useEffect(() => {
    if (already) return;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          scale.setValue(1);
          opacity.setValue(0.94);
          return;
        }
        Animated.parallel([
          Animated.spring(scale, { toValue: 1, friction: 6, tension: 160, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.94, duration: 140, useNativeDriver: true }),
        ]).start();
      });
    return () => {
      cancelled = true;
    };
  }, [already, scale, opacity]);

  return (
    <View className="flex-1 gap-6 py-6">
      <View className="items-center gap-4 py-4">
        {/* 도장: 바탕은 비우고 테두리와 글자만 대표 색 (찍힌 잉크처럼). 움직임이 있어 색은 style로 줍니다 */}
        <Animated.View
          accessible
          accessibilityLabel={`${habitName} ${restart ? `${total} ${stampUnit}` : t('streak.day', { count: streak })}`}
          style={[styles.stamp, { borderColor: theme.accent, opacity, transform: [{ scale }, { rotate: '-10deg' }] }]}>
          <View style={[styles.stampInner, { borderColor: theme.accent }]}>
            <Text style={[styles.stampLabel, { color: theme.accent }]} numberOfLines={1}>
              {habitName}
            </Text>
            {/* 큰 숫자 + 작은 "일 연속" (홈과 같은 모양, 영어 "day streak"도 잘리지 않게) */}
            <Text style={[styles.stampCount, { color: theme.accent }]} numberOfLines={1} adjustsFontSizeToFit>
              {stampNumber}
            </Text>
            <Text style={[styles.stampUnit, { color: theme.accent }]} numberOfLines={1}>
              {stampUnit}
            </Text>
            <View style={[styles.stampRule, { backgroundColor: theme.accent }]} />
            <Text style={[styles.stampDate, { color: theme.accent }]}>{toDateKey().replaceAll('-', '.')}</Text>
          </View>
        </Animated.View>
        {already ? <Text className="text-muted-foreground">{t('success.alreadyTitle')}</Text> : null}
      </View>

      {/* 놓친 날이 있으면: 광고 보고 이어가기 */}
      <BridgeOffer habitId={habitId} />
      {checkInId ? <PhotoAttachment checkInId={checkInId} optional={!!photoOptional} /> : null}
      {checkInId && questions.length > 0 ? <AnswerFields checkInId={checkInId} questions={questions} /> : null}
      {checkInId ? <NoteEditor checkInId={checkInId} /> : null}
      {checkInId && questions.length === 0 ? (
        <Button
          variant="link"
          className="self-start px-0"
          onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habitId, tab: 'settings' } })}>
          <Icon as={Plus} className="text-primary size-4" />
          <Text>{t('answers.addQuestions')}</Text>
        </Button>
      ) : null}

      <Button size="lg" onPress={() => router.dismissTo('/home')}>
        <Text>{t('common.backHome')}</Text>
      </Button>
    </View>
  );
}

/** 인증 사진: 사진 인증이면 보여주기만, 위치 인증이면 붙이거나 뗄 수 있어요 */
function PhotoAttachment({ checkInId, optional }: { checkInId: string; optional: boolean }) {
  const { t } = useTranslation();
  const photoUri = useAppStore((s) => s.checkIns.find((c) => c.id === checkInId)?.photoUri);
  const setCheckInPhoto = useAppStore((s) => s.setCheckInPhoto);
  const [problem, setProblem] = useState<'denied' | 'error' | null>(null);

  const add = async () => {
    const result = await takeCheckInPhoto();
    if (result.ok) {
      setCheckInPhoto(checkInId, result.uri);
      setProblem(null);
    } else if (result.reason !== 'canceled') {
      setProblem(result.reason);
    }
  };

  if (photoUri) {
    return (
      <View className="flex-row items-end gap-4">
        <Image source={photoSource(photoUri)} className="h-32 w-24 rounded-lg" accessibilityIgnoresInvertColors />
        {optional ? (
          <ConfirmDelete onConfirm={() => setCheckInPhoto(checkInId, undefined)}>
            <Button variant="link" className="px-0">
              <Text>{t('checkIn.removePhoto')}</Text>
            </Button>
          </ConfirmDelete>
        ) : null}
      </View>
    );
  }
  if (!optional) return null;

  return (
    <View className="gap-2">
      <Button variant="link" className="self-start px-0" onPress={add}>
        <Icon as={Plus} className="text-primary size-4" />
        <Text>{t('checkIn.addPhoto')}</Text>
      </Button>
      {problem === 'denied' ? (
        <Notice title={t('checkIn.cameraDeniedTitle')} body={t('checkIn.cameraDenied')}>
          <Button variant="link" className="self-start px-0" onPress={() => Linking.openSettings()}>
            <Text>{t('common.openSettings')}</Text>
          </Button>
        </Notice>
      ) : null}
      {problem === 'error' ? <Notice title={t('checkIn.photoTitle')} body={t('checkIn.photoError')} /> : null}
    </View>
  );
}

/** 인증 게시물에 한마디 남기기 / 고치기 */
function NoteEditor({ checkInId }: { checkInId: string }) {
  const { t } = useTranslation();
  const saved = useAppStore((s) => s.checkIns.find((c) => c.id === checkInId)?.note);
  const setCheckInNote = useAppStore((s) => s.setCheckInNote);
  const [editing, setEditing] = useState(!saved);
  const [draft, setDraft] = useState(saved ?? '');

  if (!editing && saved) {
    return (
      <View className="flex-row items-start gap-3">
        <Text className="flex-1">{saved}</Text>
        <Button variant="link" size="sm" className="h-auto px-0" onPress={() => setEditing(true)}>
          <Text>{t('note.edit')}</Text>
        </Button>
      </View>
    );
  }

  return (
    <View className="gap-1">
      <NoteInput label={t('note.label')} value={draft} onChangeText={setDraft} placeholder={t('note.placeholder')} max={NOTE_MAX} />
      <Button
        variant="link"
        className="self-end px-0"
        disabled={draft.trim().length === 0}
        onPress={() => {
          setCheckInNote(checkInId, draft);
          setEditing(false);
        }}>
        <Text>{t('note.save')}</Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: { width: 184, height: 184, borderRadius: 92, borderWidth: 3.5, padding: 6 },
  stampInner: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 2,
  },
  stampLabel: { fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 1.5, maxWidth: 120 },
  stampCount: { fontSize: 44, lineHeight: 48, fontWeight: '900', fontVariant: ['tabular-nums'] },
  stampUnit: { fontSize: 13, lineHeight: 16, fontWeight: '800', letterSpacing: 0.5 },
  stampRule: { width: 44, height: 1.5, marginVertical: 4, opacity: 0.8 },
  stampDate: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 1, fontVariant: ['tabular-nums'] },
});
