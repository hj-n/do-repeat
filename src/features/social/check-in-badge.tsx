import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { findPerson, personCheckInDays } from '@/data/sample-people';
import { useTheme } from '@/hooks/use-theme';
import { badgeTier, checkInDays } from '@/lib/badges';
import { BadgeCheck } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';

/** 인증한 날 수 (나는 내 기록에서, 다른 사람은 예시 데이터에서) */
export function useCheckInDays(authorId: string, isMe: boolean): number {
  const mine = useAppStore((s) => (isMe ? checkInDays(s.checkIns) : 0));
  if (isMe) return mine;
  const person = findPerson(authorId);
  return person ? personCheckInDays(person) : 0;
}

/**
 * 이름 옆 인증 뱃지: 채운 도장 안에 하얀 체크, 옆에 단계("1개월", "6개월", "1년").
 * 1개월 회색, 6개월 대표 색, 1년 금색이고 1년은 조금 더 커요.
 * compact면 도장만 (게시물, 피드 한 줄). 1개월 전에는 안 보여요.
 */
export function CheckInBadge({ authorId, isMe, compact = false }: { authorId: string; isMe: boolean; compact?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const tier = badgeTier(useCheckInDays(authorId, isMe));
  if (!tier) return null;
  const color = tier === 'year' ? theme.badgeYear : tier === 'halfYear' ? theme.accent : theme.badgeMonth;
  const size = tier === 'year' ? (compact ? 'size-[18px]' : 'size-6') : compact ? 'size-4' : 'size-5';
  return (
    <View accessible accessibilityLabel={t('badge.label', { tier: t(`badge.${tier}`) })} className="flex-row items-center gap-0.5">
      {/* 도장은 단계 색으로 채우고, 선(체크)은 바탕색이라 하얗게 뚫려 보여요 */}
      <Icon as={BadgeCheck} fill={color} strokeWidth={2.2} className={cn('text-background', size)} />
      {compact ? null : (
        <Text className="text-sm font-semibold" style={{ color }}>
          {t(`badge.${tier}`)}
        </Text>
      )}
    </View>
  );
}
