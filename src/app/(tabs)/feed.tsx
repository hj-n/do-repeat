import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { PillTabs } from '@/components/pill-tabs';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { CategoryFilter } from '@/features/feed/category-filter';
import { FollowingRow } from '@/features/feed/following-row';
import { PostCard } from '@/features/feed/post-card';
import { useHasNewActivity } from '@/features/feed/use-activity';
import { useFeedList, type FeedItem, type FeedMode, type PopularFilter } from '@/features/feed/use-people';
import { Heart, Search } from '@/lib/icons';
import { useAppStore } from '@/store/app-store';

/**
 * 피드 (반쯤 SNS, 한 화면)
 * - 오른쪽 위 작은 알약 [게시물 | 요약]: 게시물을 쭉(기본) 보거나, 사람마다 한 줄로 보거나
 * - 나와 팔로우한 사람이 먼저(최근 순), 아래 "추천"에 팔로우하지 않은 사람(반응 많은 순, 옆에 팔로우 버튼)
 * - 분류로 거르기 (글자 + 밑줄)
 */
export default function FeedScreen() {
  const { t } = useTranslation();
  // 게시물이 먼저 (요약은 오른쪽 위 작은 스위치로)
  const [mode, setMode] = useState<FeedMode>('posts');
  const [filter, setFilter] = useState<PopularFilter>('all');
  const following = useAppStore((s) => s.social.following);
  // 누가 위(팔로잉)로 가는지는 화면에 들어올 때 정해요: 팔로우를 눌러도 그 자리에서 튀지 않게
  const [groupBasis, setGroupBasis] = useState(following);
  useFocusEffect(
    useCallback(() => {
      setGroupBasis(useAppStore.getState().social.following);
    }, []),
  );
  const feed = useFeedList(mode, filter, groupBasis);
  const active = feed.filters.includes(filter) ? filter : 'all';
  const hasNewActivity = useHasNewActivity();

  return (
    <ListScreen<FeedItem>
      edges={['top', 'left', 'right']}
      divided={mode === 'posts' ? true : 'tight'}
      data={feed.items}
      keyExtractor={(item) => item.key}
      skipSeparator={(a, b) => a.type === 'suggested' || b.type === 'suggested'}
      renderItem={(item) =>
        item.type === 'suggested' ? (
          // 여기부터 팔로우하지 않은 사람
          <View className={mode === 'posts' ? 'pb-3 pt-8' : 'pb-1 pt-6'}>
            <Text className="text-muted-foreground text-sm font-semibold">{t('feed.suggested')}</Text>
          </View>
        ) : item.type === 'row' ? (
          <FollowingRow row={item.row} />
        ) : (
          <PostCard post={item.post} showFollow />
        )
      }
      header={
        <>
          <View className="flex-row items-center pt-2">
            <Text className="flex-1 text-4xl font-extrabold tracking-tight">{t('feed.title')}</Text>
            <View className="mr-1">
              <PillTabs<FeedMode>
                compact
                value={mode}
                onValueChange={setMode}
                options={[
                  { value: 'posts', label: t('feed.posts') },
                  { value: 'summary', label: t('feed.summary') },
                ]}
              />
            </View>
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
          <CategoryFilter filters={feed.filters} value={active} onChange={setFilter} />
        </>
      }
      empty={<EmptyState body={t('feed.emptyExplore')} />}
    />
  );
}
