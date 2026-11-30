import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TextTabs } from '@/components/text-tabs';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Toggle } from '@/components/ui/toggle';
import { FollowingRow } from '@/features/feed/following-row';
import { PostCard } from '@/features/feed/post-card';
import { useHasNewActivity } from '@/features/feed/use-activity';
import { useFollowingList, usePopularFeed, type PopularFilter } from '@/features/feed/use-people';
import { Heart, Search } from '@/lib/icons';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';

type FeedTab = 'explore' | 'following';

/**
 * 피드 (반쯤 SNS)
 * - 둘러보기 (먼저): 최근 반응이 많은 게시물, 분류로 거르기, 모르는 사람은 바로 팔로우
 * - 팔로잉: 나와 팔로우한 사람, 사람마다 한 줄 (오늘 한 사람이 위)
 */
export default function FeedScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<FeedTab>('explore');
  const [filter, setFilter] = useState<PopularFilter>('all');
  const popular = usePopularFeed();
  const followingList = useFollowingList();
  const followsAnyone = useAppStore((s) => s.social.following.length > 0);
  const hasNewActivity = useHasNewActivity();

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
          { value: 'explore', label: t('feed.explore') },
          { value: 'following', label: t('feed.following') },
        ]}
      />
    </>
  );

  if (tab === 'following') {
    return (
      <ListScreen
        edges={['top', 'left', 'right']}
        divided="tight"
        data={followingList}
        keyExtractor={(row) => row.id}
        renderItem={(row) => <FollowingRow row={row} />}
        header={
          <>
            {top}
            {!followsAnyone ? (
              <View className="flex-row flex-wrap items-center gap-x-2">
                <Text variant="muted" className="text-sm">
                  {t('feed.followingHint')}
                </Text>
                <Button variant="link" className="h-auto px-0" onPress={() => router.push('/discover')}>
                  <Text className="text-sm">{t('feed.findPeople')}</Text>
                </Button>
              </View>
            ) : (
              <></>
            )}
          </>
        }
        empty={<EmptyState title={t('feed.emptyFollowingTitle')} body={t('feed.emptyFollowing')} />}
      />
    );
  }

  const active = popular.filters.includes(filter) ? filter : 'all';
  return (
    <ListScreen
      edges={['top', 'left', 'right']}
      divided
      data={popular.posts.get(active) ?? []}
      keyExtractor={(p) => p.id}
      renderItem={(post) => <PostCard post={post} showFollow />}
      header={
        <>
          {top}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6" contentContainerClassName="gap-2 px-6">
            {popular.filters.map((id) => {
              const selected = id === active;
              const label = id === 'all' ? t('feed.popularAll') : t(`categories.${id}`);
              return (
                <Toggle
                  key={id}
                  pressed={selected}
                  onPressedChange={() => setFilter(id)}
                  aria-label={label}
                  className={cn(
                    'rounded-full px-4',
                    selected
                      ? 'bg-foreground hover:bg-foreground/90 active:bg-foreground/90'
                      : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/80'
                  )}>
                  <Text
                    className={cn(
                      'bg-transparent px-0 text-sm font-semibold',
                      selected ? 'text-background' : 'text-secondary-foreground'
                    )}>
                    {label}
                  </Text>
                </Toggle>
              );
            })}
          </ScrollView>
        </>
      }
      empty={<EmptyState body={t('feed.emptyExplore')} />}
    />
  );
}
