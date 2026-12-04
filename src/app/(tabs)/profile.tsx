import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TextTabs } from '@/components/text-tabs';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { PhotoGridRow, toGridRows } from '@/features/feed/photo-grid';
import { PostCard } from '@/features/feed/post-card';
import { useMe, useMyPosts } from '@/features/feed/use-feed';
import { CheckInBadge } from '@/features/social/check-in-badge';
import { ProfileHeader } from '@/features/social/profile-header';
import { MyRepeatList } from '@/features/social/repeat-list';
import { Settings } from '@/lib/icons';
import type { CheckInPost } from '@/lib/posts';
import { useAppStore } from '@/store/app-store';

type ProfileTab = 'grid' | 'posts';

/** 내 프로필: 이름, 숫자, 그리고 내 기록 (사진 격자 / 게시물) */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const me = useMe();
  const posts = useMyPosts();
  const profile = useAppStore((s) => s.profile);
  const social = useAppStore((s) => s.social);
  const habits = useAppStore((s) => s.habits);
  const [tab, setTab] = useState<ProfileTab>('grid');
  // "반복"을 누르면 무엇을 반복하는지 펼쳐져요
  const [showRepeats, setShowRepeats] = useState(false);
  const gridRows = useMemo(
    () => toGridRows(posts.filter((p): p is CheckInPost => p.kind === 'checkIn')),
    [posts],
  );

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
          { label: t('profile.repeats'), value: habits.length, onPress: () => setShowRepeats((v) => !v), open: showRepeats },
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
        {showRepeats ? <MyRepeatList habits={habits} /> : null}
        {social.incoming.length > 0 ? (
          <Button variant="link" size="sm" className="self-start px-0" onPress={() => router.push('/requests')}>
            <Text>{t('profile.requests', { count: social.incoming.length })}</Text>
          </Button>
        ) : null}
      </ProfileHeader>
      <TextTabs<ProfileTab>
        value={tab}
        onValueChange={setTab}
        options={[
          { value: 'grid', label: t('profile.grid') },
          { value: 'posts', label: t('profile.posts') },
        ]}
      />
    </>
  );

  if (tab === 'grid') {
    return (
      <ListScreen
        edges={['top', 'left', 'right']}
        divided="grid"
        data={gridRows}
        keyExtractor={(row) => row[0].id}
        renderItem={(row) => <PhotoGridRow row={row} />}
        header={header}
        empty={<EmptyState body={t('profile.noPosts')} />}
      />
    );
  }

  return (
    <ListScreen
      edges={['top', 'left', 'right']}
      divided
      data={posts}
      keyExtractor={(p) => p.id}
      renderItem={(post) => <PostCard post={post} />}
      header={header}
      empty={<EmptyState body={t('profile.noPosts')} />}
    />
  );
}
