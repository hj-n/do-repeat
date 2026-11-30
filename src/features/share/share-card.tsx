import type { ComponentRef, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { habitTitle } from '@/lib/habits';
import { milestoneStops, type Post } from '@/lib/posts';

/** 인스타 스토리 비율 (9:16). 휴대폰에서는 1080×1920으로 저장해요 */
export const CARD_WIDTH = 270;
export const CARD_HEIGHT = 480;

// 카드는 앱이 다크 모드여도 늘 같은 모습이라, 색을 className 대신 고정값으로 줘요
const C = Colors.light;

/**
 * 공유 카드: Do Repeat · 사진 · 반복 이름 · 큰 숫자 · 총 횟수와 날짜.
 * 달성 게시물이면 사진 대신 7→365일 선을 그려요.
 */
export function ShareCard({ post, ref }: { post: Post; ref?: Ref<ComponentRef<typeof View>> }) {
  const { t } = useTranslation();
  const habit = habitTitle(post.habit, t);
  const restart = post.kind === 'checkIn' && post.days < 2 && post.total > 1;
  const big = restart && post.kind === 'checkIn' ? post.total : post.days;
  const unit = restart ? t('streak.nth') : t('streak.unit');
  const date = post.at.slice(0, 10).replaceAll('-', '.');

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <Text style={styles.brand}>Do Repeat</Text>

      <View style={styles.middle}>
        {post.kind === 'checkIn' && post.photo ? (
          <Image source={post.photo} style={styles.photo} resizeMode="cover" />
        ) : post.kind === 'milestone' ? (
          <MilestoneLine days={post.days} />
        ) : null}
      </View>

      <View style={styles.bottom}>
        <Text style={styles.habit} numberOfLines={1}>
          {habit}
        </Text>
        <View style={styles.numberRow}>
          <Text style={styles.number}>{big}</Text>
          <Text style={styles.unit}>{unit}</Text>
        </View>
        <Text style={styles.meta}>
          {post.kind === 'checkIn' ? `${t('streak.total', { count: post.total })} · ${date}` : date}
        </Text>
      </View>
    </View>
  );
}

/** 달성 카드의 선: 7·30·50·100·200·365일, 지금까지 온 만큼 파랗게 */
function MilestoneLine({ days }: { days: number }) {
  const stops = milestoneStops(days);
  const reached = Math.max(0, stops.indexOf(days));
  return (
    <View style={styles.line}>
      <View style={[styles.track, { backgroundColor: C.grid }]} />
      <View style={[styles.track, { backgroundColor: C.accent, right: undefined, width: `${(reached / (stops.length - 1)) * 100}%` }]} />
      {stops.map((stop, i) => (
        <View
          key={stop}
          style={[
            styles.stop,
            { left: `${(i / (stops.length - 1)) * 100}%` },
            stop === days ? styles.stopNow : null,
            { backgroundColor: stop <= days ? C.accent : C.background, borderColor: stop <= days ? C.accent : C.border },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: C.background,
    padding: 24,
    justifyContent: 'space-between',
  },
  brand: { color: C.text, fontSize: 13, fontWeight: '800', letterSpacing: -0.2 },
  middle: { flex: 1, justifyContent: 'center' },
  photo: { width: CARD_WIDTH - 48, height: CARD_WIDTH - 48, borderRadius: 14 },
  bottom: { gap: 2 },
  habit: { color: C.text, fontSize: 17, fontWeight: '700' },
  numberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  number: { color: C.accent, fontSize: 56, lineHeight: 62, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: C.text, fontSize: 15, fontWeight: '600' },
  meta: { color: C.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] },
  line: { height: 16, marginHorizontal: 8, justifyContent: 'center' },
  track: { position: 'absolute', left: 0, right: 0, height: 2, top: 7 },
  stop: { position: 'absolute', top: 2, width: 12, height: 12, marginLeft: -6, borderRadius: 6, borderWidth: 2 },
  stopNow: { top: 0, width: 16, height: 16, marginLeft: -8, borderRadius: 8 },
});
