import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TopBar } from '@/components/top-bar';
import { Text } from '@/components/ui/text';
import { checkInCaption } from '@/features/feed/post-card';
import { useActivity, type ActivityItem } from '@/features/feed/use-activity';
import { useMyPosts } from '@/features/feed/use-feed';
import { UserAvatar } from '@/features/social/user-avatar';
import { timeAgo } from '@/lib/dates';
import { habitTitle } from '@/lib/habits';
import { useAppStore } from '@/store/app-store';

/**
 * 알림: 내 인증에 누가 좋아요를 누르고 댓글을 남겼나 (최신 순). 누르면 그 게시물로.
 * 지금은 앱 안에서만 보여요. 휴대폰 알림으로 받는 건 서버가 생긴 뒤에.
 */
export default function ActivityScreen() {
  const { t, i18n } = useTranslation();
  const items = useActivity();
  const posts = useMyPosts();
  const markActivitySeen = useAppStore((s) => s.markActivitySeen);
  const captions = useMemo(
    () => new Map(posts.map((p) => [p.id, p.kind === 'checkIn' ? checkInCaption(p, habitTitle(p.habit, t), t) : habitTitle(p.habit, t)])),
    [posts, t],
  );

  // 이 화면을 열면 지금까지의 알림은 본 걸로
  useEffect(() => {
    markActivitySeen();
  }, [markActivitySeen]);

  return (
    <ListScreen
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={(item) => <Row item={item} caption={captions.get(item.postId)} when={timeAgo(item.at, t, i18n.language)} />}
      header={<TopBar title={t('activity.title')} fallback="/feed" />}
      empty={<EmptyState body={t('activity.empty')} />}
    />
  );
}

function Row({ item, caption, when }: { item: ActivityItem; caption?: string; when: string }) {
  const { t } = useTranslation();
  const suffix = item.kind === 'like' ? t('activity.liked') : t('activity.commented');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${item.person.displayName}${suffix}`}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: item.postId } })}
      className="flex-row items-center gap-3 py-1.5">
      <UserAvatar name={item.person.displayName} className="size-10" />
      <View className="flex-1 gap-0.5">
        <Text className="text-[15px]">
          <Text className="text-[15px] font-semibold">{item.person.displayName}</Text>
          {suffix}
          <Text className="text-muted-foreground text-[13px]">{`  ${when}`}</Text>
        </Text>
        {item.kind === 'comment' ? <Text className="text-[15px]">{item.text}</Text> : null}
        {caption ? (
          <Text className="text-muted-foreground text-sm" numberOfLines={1}>
            {caption}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
