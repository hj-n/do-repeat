import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { FollowButton } from '@/features/social/follow-button';
import { UserAvatar } from '@/features/social/user-avatar';
import { habitTitle } from '@/lib/habits';
import { MapPin } from '@/lib/icons';

import type { ExploreRow as Row } from './use-people';

/** 둘러보기 한 사람: 이름, "아침 러닝 · 30일 연속", 최근 사진(없으면 위치 인증 표시), 팔로우 */
export function ExploreRow({ row }: { row: Row }) {
  const { t } = useTranslation();
  const { person, habit, photos } = row;
  const line = `${habitTitle(habit, t)} · ${t('streak.day', { count: habit.streak })}`;

  return (
    <View className="flex-row items-start gap-3 py-3.5">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${person.displayName}, ${line}`}
        onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
        className="flex-1 flex-row gap-3">
        <UserAvatar name={person.displayName} className="size-10" />
        <View className="flex-1 gap-2">
          <View>
            <Text className="font-semibold" numberOfLines={1}>
              {person.displayName}
            </Text>
            <Text numberOfLines={1}>{line}</Text>
          </View>
          {photos.length ? (
            <View className="flex-row gap-1.5">
              {photos.map((photo, i) => (
                <Image key={i} source={photo} className="size-14 rounded-md" resizeMode="cover" accessibilityLabel={t('method.photo')} />
              ))}
            </View>
          ) : habit.method === 'location' ? (
            // 장소 이름은 그 사람만 알아요
            <View className="flex-row items-center gap-1">
              <Icon as={MapPin} className="text-muted-foreground size-3.5" />
              <Text className="text-muted-foreground text-sm">{t('feed.verifiedByLocation')}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      <FollowButton person={person} quiet />
    </View>
  );
}
