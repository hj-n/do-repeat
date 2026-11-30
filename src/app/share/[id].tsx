import { Redirect, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { usePost } from '@/features/feed/use-feed';
import { ShareCard } from '@/features/share/share-card';
import { canShareImages, shareCardImage } from '@/lib/share-image';

/** 내 게시물을 인스타 스토리 크기 카드로 보여주고, 그림으로 공유해요 */
export default function ShareScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [result, setResult] = useState<'unavailable' | 'error' | null>(null);
  if (!post || !post.author.isMe) return <Redirect href="/profile" />;

  const share = async () => {
    const outcome = await shareCardImage(card, t('share.title'));
    setResult(outcome === 'shared' ? null : outcome);
  };

  return (
    <Screen
      footer={
        <View className="gap-2">
          <Button size="lg" onPress={share} disabled={!canShareImages}>
            <Text>{t('share.button')}</Text>
          </Button>
          {!canShareImages || result === 'unavailable' ? (
            <Text variant="muted" className="text-center text-sm">
              {t('share.phoneOnly')}
            </Text>
          ) : result === 'error' ? (
            <Text variant="muted" className="text-center text-sm">
              {t('share.error')}
            </Text>
          ) : null}
        </View>
      }>
      <TopBar title={t('share.title')} fallback="/profile" />
      {/* 카드 둘레에만 옅은 선: 흰 카드가 흰 화면에서도 보이게 (그림에는 안 들어가요) */}
      <View className="border-border self-center overflow-hidden rounded-2xl border">
        <ShareCard post={post} ref={card} />
      </View>
    </Screen>
  );
}
