import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TopBar } from '@/components/top-bar';
import { useTodayFollowing } from '@/features/feed/use-people';
import { PersonRow } from '@/features/social/person-row';
import { habitTitle } from '@/lib/habits';

/** 오늘 한 사람: 팔로우하는 사람 중 오늘 인증한 사람과 그 반복 */
export default function TodayScreen() {
  const { t } = useTranslation();
  const today = useTodayFollowing();

  return (
    <ListScreen
      data={today}
      keyExtractor={(e) => e.person.id}
      renderItem={({ person, posts }) => (
        <PersonRow
          person={person}
          subtitle={posts.map((p) => `${habitTitle(p.habit, t)} · ${t('streak.day', { count: p.days })}`).join(', ')}
        />
      )}
      header={<TopBar title={t('today.title')} fallback="/feed" />}
      empty={<EmptyState body={t('feed.emptyExplore')} />}
    />
  );
}
