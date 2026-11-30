import { router } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TextTabs } from '@/components/text-tabs';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Toggle } from '@/components/ui/toggle';
import { ExploreRow } from '@/features/feed/explore-row';
import { PostCard } from '@/features/feed/post-card';
import { TodayLine } from '@/features/feed/today-line';
import { useFollowingFeed } from '@/features/feed/use-feed';
import { useHasNewActivity } from '@/features/feed/use-activity';
import { useExplore } from '@/features/feed/use-people';
import type { CategoryId } from '@/lib/categories';
import { Heart, Search } from '@/lib/icons';
import { cn } from '@/lib/utils';

type FeedTab = 'following' | 'explore';

/**
 * 피드
 * - 팔로잉: 아는 사람들이 오늘 했나 (맨 위 "오늘 한 줄" + 나와 팔로우한 사람의 게시물)
 * - 둘러보기: 같은 분류를 반복하는 새 사람 찾기 (분류 칩 + 사람 목록)
 */
export default function FeedScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<FeedTab>('following');
  const following = useFollowingFeed();
  const hasNewActivity = useHasNewActivity();
  const explore = useExplore();
  const [picked, setPicked] = useState<CategoryId | null>(null);
  const category = picked ?? explore.categories[0]?.id;
  const count = explore.categories.find((c) => c.id === category)?.count ?? 0;

  const top = (
    <>
      <View className="flex-row items-center pt-2">
        <Text className="flex-1 text-4xl font-extrabold tracking-tight">{t('feed.title')}</Text>
        <Button
          variant="ghost"
          size="icon"
          accessibilityLabel={hasNewActivity ? `${t('activity.title')}, ${t('activity.new')}` : t('activity.title')}
          onPress={() => router.push('/activity')}>
          <Icon as={Heart} className="size-6" />
          {/* 새 알림이 있으면 작은 점 */}
          {hasNewActivity ? <View className="bg-primary absolute right-1.5 top-1.5 size-2 rounded-full" /> : null}
        </Button>
        <Button variant="ghost" size="icon" accessibilityLabel={t('feed.findPeople')} onPress={() => router.push('/discover')}>
          <Icon as={Search} className="size-6" />
        </Button>
      </View>
      <TextTabs<FeedTab>
        value={tab}
        onValueChange={setTab}
        options={[
          { value: 'following', label: t('feed.following') },
          { value: 'explore', label: t('feed.explore') },
        ]}
      />
    </>
  );

  if (tab === 'explore') {
    const header: ReactElement = (
      <>
        {top}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6" contentContainerClassName="gap-2 px-6">
          {explore.categories.map(({ id }) => {
            const selected = id === category;
            return (
              <Toggle
                key={id}
                pressed={selected}
                onPressedChange={() => setPicked(id)}
                aria-label={t(`categories.${id}`)}
                className={cn(
                  'rounded-full px-4',
                  selected
                    ? 'bg-primary hover:bg-primary/90 active:bg-primary/90'
                    : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/80'
                )}>
                <Text
                  className={cn(
                    'bg-transparent px-0 font-semibold',
                    selected ? 'text-primary-foreground' : 'text-secondary-foreground'
                  )}>
                  {t(`categories.${id}`)}
                </Text>
              </Toggle>
            );
          })}
        </ScrollView>
        {count > 0 ? <Text className="text-muted-foreground text-sm font-medium">{t('explore.count', { count })}</Text> : <></>}
      </>
    );
    return (
      <ListScreen
        edges={['top', 'left', 'right']}
        divided="tight"
        data={category ? (explore.rows.get(category) ?? []) : []}
        keyExtractor={(row) => row.person.id}
        renderItem={(row) => <ExploreRow row={row} />}
        header={header}
        empty={<EmptyState body={t('feed.emptyExplore')} />}
      />
    );
  }

  return (
    <ListScreen
      edges={['top', 'left', 'right']}
      divided
      data={following}
      keyExtractor={(p) => p.id}
      renderItem={(post) => <PostCard post={post} />}
      header={
        <>
          {top}
          <TodayLine />
        </>
      }
      empty={
        <EmptyState title={t('feed.emptyFollowingTitle')} body={t('feed.emptyFollowing')}>
          <Button variant="link" onPress={() => router.push('/discover')}>
            <Text>{t('feed.findPeople')}</Text>
          </Button>
        </EmptyState>
      }
    />
  );
}
