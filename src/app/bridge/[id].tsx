import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { bridgeableGap, bridgeAds } from '@/lib/bridge';
import { showSamples } from '@/lib/build';
import { useAppStore, useCheckInDays, useStreak } from '@/store/app-store';

/**
 * 이어가기 광고. 지금은 미리보기라 실제 광고 대신 카운트다운을 보여줘요.
 * 실제 앱에서는 이 자리에 보상형 광고(Google AdMob)를 띄우고, 끝까지 봤을 때만 이어요.
 * 중간에 나가면 이어지지 않아요.
 */
export default function BridgeScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const habitId = id ?? '';
  const days = useCheckInDays(habitId);
  const streak = useStreak(habitId);
  const bridgeDays = useAppStore((s) => s.bridgeDays);
  // 화면을 연 때의 놓친 날 (이어간 뒤에도 바뀌지 않게 처음 값만)
  const [gap] = useState(() => bridgeableGap(days));
  const ads = gap ? bridgeAds(gap.missed.length) : [];
  const total = ads.reduce((sum, s) => sum + s, 0);
  const [elapsed, setElapsed] = useState(0);
  const done = gap !== null && elapsed >= total;

  useEffect(() => {
    if (!gap) return;
    const timer = setInterval(() => setElapsed((e) => Math.min(total, e + 1)), 1000);
    return () => clearInterval(timer);
  }, [gap, total]);

  // 끝까지 보면 놓친 날들을 이어요
  useEffect(() => {
    if (done && gap) bridgeDays(habitId, gap.missed);
  }, [done, gap, habitId, bridgeDays]);

  if (!gap) return <Redirect href="/home" />;

  // 지금 몇 번째 광고이고 몇 초 남았나
  let start = 0;
  let index = 0;
  while (index < ads.length - 1 && elapsed >= start + ads[index]) start += ads[index++];
  const left = Math.max(0, start + ads[index] - elapsed);

  if (done) {
    return (
      <Screen
        footer={
          <Button size="lg" onPress={() => router.back()}>
            <Text>{t('common.backHome')}</Text>
          </Button>
        }>
        <View className="flex-1 items-center justify-center gap-2">
          <Text className="text-muted-foreground font-semibold">{t('bridge.done')}</Text>
          <Text className="text-primary text-6xl font-extrabold tabular-nums">{streak.current}</Text>
          <Text className="font-semibold">{t('streak.unit')}</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar title={t('bridge.adTitle')} subtitle={ads.length > 1 ? `${index + 1}/${ads.length}` : undefined} />
      <View className="flex-1 justify-center gap-6">
        {/* 실제 광고가 들어갈 자리 */}
        <View className="bg-muted aspect-video items-center justify-center rounded-xl">
          {/* 미리보기·개발 중에만 "광고 자리" 글씨 */}
          {showSamples ? <Text className="text-muted-foreground text-sm">{t('bridge.placeholder')}</Text> : null}
        </View>
        <View className="items-center gap-1">
          <Text className="text-5xl font-extrabold tabular-nums" accessibilityLabel={t('bridge.secondsLeft', { count: left })}>
            {left}
          </Text>
          <Text className="text-muted-foreground text-center">{t('bridge.note', { count: gap.missed.length })}</Text>
        </View>
        <Progress value={(elapsed / total) * 100} className="h-1" indicatorClassName="bg-primary" />
      </View>
    </Screen>
  );
}
