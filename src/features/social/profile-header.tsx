import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Lock } from '@/lib/icons';

import { UserAvatar } from './user-avatar';

/** 숫자 하나. open이면 그 아래 목록이 펼쳐진 상태 (글자를 진하게) */
type Stat = { label: string; value: number; onPress?: () => void; open?: boolean };

type ProfileHeaderProps = {
  displayName: string;
  username: string;
  avatarUri?: string;
  bio?: string;
  isPrivate: boolean;
  privateLabel: string;
  stats: Stat[];
  /** 이름 줄 오른쪽 버튼 (팔로우, 편집) */
  action?: ReactNode;
  /** 이름 옆 인증 뱃지 */
  badge?: ReactNode;
  /** 숫자 아래 (펼친 반복 목록, 요청 등) */
  children?: ReactNode;
};

/**
 * 프로필 위쪽: [동그라미 · 이름/@아이디 · 오른쪽 버튼] 한 줄, 소개, 숫자들 한 줄.
 * 버튼을 이름 옆에 두어 위아래로 늘어놓지 않아요.
 */
export function ProfileHeader({ displayName, username, avatarUri, bio, isPrivate, privateLabel, stats, action, badge, children }: ProfileHeaderProps) {
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-4">
        <UserAvatar name={displayName} uri={avatarUri} className="size-16" textClassName="text-2xl" />
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-1">
            <Text className="shrink text-2xl font-semibold tracking-tight" numberOfLines={1}>
              {displayName}
            </Text>
            {badge}
            {isPrivate ? (
              <View accessible accessibilityLabel={privateLabel}>
                <Icon as={Lock} className="text-muted-foreground size-4" />
              </View>
            ) : null}
          </View>
          {/* 이름을 아직 안 정했으면(이름 자리에 아이디) 아이디를 두 번 쓰지 않아요 */}
          {displayName !== username ? (
            <Text className="text-muted-foreground" numberOfLines={1}>
              @{username}
            </Text>
          ) : null}
        </View>
        {action}
      </View>

      {bio ? <Text>{bio}</Text> : null}

      <View className="flex-row flex-wrap gap-x-6 gap-y-1">
        {stats.map((stat) => (
          <Pressable
            key={stat.label}
            disabled={!stat.onPress}
            accessibilityRole={stat.onPress ? 'button' : undefined}
            accessibilityState={stat.open !== undefined ? { expanded: stat.open } : undefined}
            hitSlop={6}
            onPress={stat.onPress}
            className="flex-row items-baseline gap-1">
            <Text className="font-semibold tabular-nums">{stat.value}</Text>
            <Text className={stat.open ? 'text-foreground font-medium' : 'text-muted-foreground'}>{stat.label}</Text>
          </Pressable>
        ))}
      </View>
      {children}
    </View>
  );
}
