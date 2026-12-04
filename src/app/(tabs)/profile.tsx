import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { PhotoGridRow, toGridRows } from '@/features/feed/photo-grid';
import { useMe, useMyPosts } from '@/features/feed/use-feed';
import { CheckInBadge } from '@/features/social/check-in-badge';
import { ProfileHeader } from '@/features/social/profile-header';
import { MyRepeatList } from '@/features/social/repeat-list';
import { Settings } from '@/lib/icons';
import { habitKey } from '@/lib/posts';
import { useAppStore } from '@/store/app-store';

/** 내 프로필: 이름, 숫자, 그리고 내 기록 격자 (칸을 누르면 게시물로 쭉). 반복 하나를 고르면 그 반복만 격자로 */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const me = useMe();
  const posts = useMyPosts();
  const profile = useAppStore((s) => s.profile);
  const social = useAppStore((s) => s.social);
  const habits = useAppStore((s) => s.habits);
  // "반복"을 누르면 무엇을 반복하는지 펼쳐지고, 하나를 누르면 격자에 그 반복만 (접으면 다시 전체)
  const [showRepeats, setShowRepeats] = useState(false);
  const [habitFilter, setHabitFilter] = useState<string | null>(null);
  const gridRows = useMemo(
    () => toGridRows(habitFilter ? posts.filter((p) => habitKey(p.habit) === habitFilter) : posts),
    [posts, habitFilter],
  );
  const toggleRepeats = () => {
    setShowRepeats((v) => !v);
    setHabitFilter(null);
  };

  const header = (
    <>
      <View className="flex-row justify-end">
        <Button variant="ghost" size="icon" accessibilityLabel={t('settings.title')} onPress={() => router.push('/settings')}>
          <Icon as={Settings} className="size-6" />
        </Button>
      </View>
      <ProfileHeader
        displayName={me.displayName}
        username={me.username}
        avatarUri={profile.avatarUri}
        bio={profile.bio}
        isPrivate={profile.isPrivate}
        privateLabel={t('profile.privateAccount')}
        badge={<CheckInBadge authorId={me.id} isMe />}
        action={
          <Button variant="secondary" size="sm" className="rounded-full px-4" onPress={() => router.push('/profile-edit')}>
            <Text>{t('profile.edit')}</Text>
          </Button>
        }
        stats={[
          { label: t('profile.repeats'), value: habits.length, onPress: toggleRepeats, open: showRepeats },
          {
            label: t('profile.followers'),
            value: social.followers.length,
            onPress: () => router.push({ pathname: '/follows', params: { tab: 'followers' } }),
          },
          {
            label: t('profile.following'),
            value: social.following.length,
            onPress: () => router.push({ pathname: '/follows', params: { tab: 'following' } }),
          },
        ]}>
        {showRepeats ? <MyRepeatList habits={habits} selected={habitFilter} onSelect={setHabitFilter} /> : null}
        {social.incoming.length > 0 ? (
          <Button variant="link" size="sm" className="self-start px-0" onPress={() => router.push('/requests')}>
            <Text>{t('profile.requests', { count: social.incoming.length })}</Text>
          </Button>
        ) : null}
      </ProfileHeader>
    </>
  );

  return (
    <ListScreen
      edges={['top', 'left', 'right']}
      divided="grid"
      data={gridRows}
      keyExtractor={(row) => row[0].id}
      renderItem={(row) => <PhotoGridRow row={row} author="me" habit={habitFilter} />}
      header={header}
      empty={<EmptyState body={t('profile.noPosts')} />}
    />
  );
}
