import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TopBar } from '@/components/top-bar';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { canSeeAccount, findPerson } from '@/data/sample-people';
import { PhotoGridRow, toGridRows } from '@/features/feed/photo-grid';
import { visiblePostsOf } from '@/features/feed/use-feed';
import { CheckInBadge } from '@/features/social/check-in-badge';
import { FollowButton } from '@/features/social/follow-button';
import { ProfileHeader } from '@/features/social/profile-header';
import { PersonRepeatList } from '@/features/social/repeat-list';
import { Lock } from '@/lib/icons';
import { habitKey } from '@/lib/posts';
import { useFollowStatus } from '@/store/app-store';

/** 다른 사람 프로필: 기록은 격자 (칸을 누르면 게시물로 쭉). 비공개 계정은 팔로우가 수락되기 전까지 잠겨 있어요 */
export default function UserScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const person = findPerson(id);
  const following = useFollowStatus(id ?? '') === 'following';
  const posts = useMemo(() => (person ? visiblePostsOf(person, following) : []), [person, following]);
  // "반복"을 누르면 무엇을 반복하는지 펼쳐지고, 하나를 누르면 격자에 그 반복만 (접으면 다시 전체)
  const [showRepeats, setShowRepeats] = useState(false);
  const [habitFilter, setHabitFilter] = useState<string | null>(null);
  const shown = useMemo(() => (habitFilter ? posts.filter((p) => habitKey(p.habit) === habitFilter) : posts), [posts, habitFilter]);

  if (!person) {
    return (
      <ListScreen
        data={[]}
        keyExtractor={() => ''}
        renderItem={() => <View />}
        header={<TopBar title="" fallback="/feed" />}
        empty={<EmptyState body={t('user.notFound')} />}
      />
    );
  }

  const locked = !canSeeAccount(person, following);

  return (
    <ListScreen
      divided="grid"
      data={toGridRows(shown)}
      keyExtractor={(row) => row[0].id}
      renderItem={(row) => <PhotoGridRow row={row} author={person.id} habit={habitFilter} />}
      header={
        <>
          <TopBar title={`@${person.username}`} fallback="/feed" />
          <ProfileHeader
            displayName={person.displayName}
            username={person.username}
            avatarUri={person.avatar}
            bio={person.bio}
            isPrivate={person.isPrivate}
            privateLabel={t('profile.privateAccount')}
            action={<FollowButton person={person} />}
            badge={<CheckInBadge authorId={person.id} isMe={false} />}
            stats={[
              {
                label: t('profile.repeats'),
                value: person.habits.length,
                // 비공개로 잠겨 있으면 무엇을 반복하는지는 안 보여요
                onPress: locked
                  ? undefined
                  : () => {
                      setShowRepeats((v) => !v);
                      setHabitFilter(null);
                    },
                open: locked ? undefined : showRepeats,
              },
              { label: t('profile.followers'), value: person.followerCount + (following ? 1 : 0) },
              { label: t('profile.following'), value: person.followingCount },
            ]}>
            {showRepeats && !locked ? <PersonRepeatList person={person} selected={habitFilter} onSelect={setHabitFilter} /> : null}
          </ProfileHeader>
          {locked ? (
            <View className="items-center gap-2 py-8">
              <Icon as={Lock} className="text-muted-foreground size-6" />
              <Text className="font-semibold">{t('user.lockedTitle')}</Text>
            </View>
          ) : null}
        </>
      }
      empty={locked ? undefined : <EmptyState body={t('profile.noPosts')} />}
    />
  );
}
