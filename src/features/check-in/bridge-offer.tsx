import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { bridgeableGap, bridgeAds } from '@/lib/bridge';
import { useCheckInDays } from '@/store/app-store';

/** "광고 15초" / "광고 30초 2개" */
export function adLabel(ads: number[], t: TFunction): string {
  return ads.length === 1 ? t('bridge.adOne', { seconds: ads[0] }) : t('bridge.adMany', { seconds: ads[0], count: ads.length });
}

/**
 * 오늘 인증한 뒤: 놓친 날(1~7일)이 있으면 "21일 연속, 이어갈까요?" · "3일 놓침 · 광고 30초 2개"
 * 사용자가 고를 때만 광고를 봐요 (보상형). 안 누르면 그냥 새로 시작해요.
 */
export function BridgeOffer({ habitId }: { habitId: string }) {
  const { t } = useTranslation();
  const days = useCheckInDays(habitId);
  const gap = useMemo(() => bridgeableGap(days), [days]);
  if (!gap) return null;
  const ads = bridgeAds(gap.missed.length);

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text className="text-[17px] font-semibold">{t('bridge.offerTitle', { count: gap.streakBefore })}</Text>
        <Text className="text-muted-foreground text-sm">{t('bridge.offerBody', { count: gap.missed.length, ad: adLabel(ads, t) })}</Text>
      </View>
      <Button variant="secondary" size="lg" onPress={() => router.push({ pathname: '/bridge/[id]', params: { id: habitId } })}>
        <Text>{t('bridge.watch')}</Text>
      </Button>
    </View>
  );
}
