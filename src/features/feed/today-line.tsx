import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { UserAvatar } from '@/features/social/user-avatar';
import { ChevronRight } from '@/lib/icons';

import { useTodayFollowing } from './use-people';

/**
 * 팔로잉 맨 위 한 줄: "Mina, 준 외 11명이 오늘 했어요".
 * 팔로우가 아무리 많아도 높이는 한 줄이에요. 누르면 오늘 한 사람 목록.
 */
export function TodayLine() {
  const { t } = useTranslation();
  const today = useTodayFollowing();
  if (today.length === 0) return null;

  const [a, b] = today.map((e) => e.person.displayName);
  const names = b ? t('today.pair', { a, b }) : a;
  const rest = today.length > 2 ? t('today.others', { count: today.length - 2 }) : t('today.someone');

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${names}${rest}`}
      onPress={() => router.push('/today')}
      className="flex-row items-center gap-2.5 py-1">
      <View className="flex-row">
        {today.slice(0, 3).map((e, i) => (
          <UserAvatar
            key={e.person.id}
            name={e.person.displayName}
            className={i ? 'border-background -ml-2.5 size-7 border-2' : 'border-background size-7 border-2'}
            textClassName="text-[11px]"
          />
        ))}
      </View>
      <Text className="flex-1 text-[15px]" numberOfLines={1}>
        <Text className="text-[15px] font-semibold">{names}</Text>
        {rest}
      </Text>
      <Icon as={ChevronRight} className="text-muted-foreground size-4" />
    </Pressable>
  );
}
