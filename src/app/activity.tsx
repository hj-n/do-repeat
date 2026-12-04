import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, View, type ImageSourcePropType } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ListScreen } from '@/components/list-screen';
import { TopBar } from '@/components/top-bar';
import { Text } from '@/components/ui/text';
import { checkInCaption } from '@/features/feed/post-card';
import { useActivity, type ActivityGroup } from '@/features/feed/use-activity';
import { useMyPosts } from '@/features/feed/use-feed';
import { UserAvatar } from '@/features/social/user-avatar';
import { timeAgo, timeOf } from '@/lib/dates';
import { habitTitle } from '@/lib/habits';
import { useAppStore } from '@/store/app-store';

/**
 * 알림: 내 인증에 달린 좋아요·댓글. 같은 게시물에 달린 건 한 줄로 합쳐요
 * ("운동 · 22일 연속 / Mina, Leo 외 3명 · 좋아요 5 · 댓글 2 / 가장 최근 댓글").
 * 지금은 앱 안에서만 보여요. 휴대폰 알림으로 받는 건 서버가 생긴 뒤에 (그때도 게시물마다 하나로).
 */
export default function ActivityScreen() {
  const { t, i18n } = useTranslation();
  const groups = useActivity();
  const posts = useMyPosts();
  const markActivitySeen = useAppStore((s) => s.markActivitySeen);
  // 이 화면을 열기 전에 마지막으로 본 때 (그 뒤에 온 반응이 있는 줄에 점)
  const [seenBefore] = useState(() => useAppStore.getState().activitySeenAt);
  const byId = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);

  // 이 화면을 열면 지금까지의 알림은 본 걸로
  useEffect(() => {
    markActivitySeen();
  }, [markActivitySeen]);

  return (
    <ListScreen
      data={groups}
      keyExtractor={(g) => g.postId}
      divided="tight"
      renderItem={(group) => {
        const post = byId.get(group.postId);
        const caption = post
          ? post.kind === 'checkIn'
            ? checkInCaption(post, habitTitle(post.habit, t), t)
            : habitTitle(post.habit, t)
          : '';
        return (
          <Row
            group={group}
            caption={caption}
            photo={post?.kind === 'checkIn' ? post.photo : undefined}
            when={timeAgo(group.latestAt, t, i18n.language)}
            isNew={!seenBefore || timeOf(group.latestAt) > timeOf(seenBefore)}
          />
        );
      }}
      header={<TopBar title={t('activity.title')} fallback="/feed" />}
      empty={<EmptyState body={t('activity.empty')} />}
    />
  );
}

/** "Mina", "Mina, Leo", "Mina, Leo 외 3명" */
function peopleLine(people: ActivityGroup['people'], t: TFunction): string {
  const [a, b] = people.map((p) => p.displayName);
  const names = b ? t('today.pair', { a, b }) : a;
  return people.length > 2 ? t('activity.andOthers', { names: `${a}, ${b}`, count: people.length - 2 }) : names;
}

function Row({
  group,
  caption,
  photo,
  when,
  isNew,
}: {
  group: ActivityGroup;
  caption: string;
  photo?: ImageSourcePropType;
  when: string;
  isNew: boolean;
}) {
  const { t } = useTranslation();
  const counts = [
    group.likeCount ? t('activity.likes', { count: group.likeCount }) : null,
    group.comments.length ? t('activity.comments', { count: group.comments.length }) : null,
  ].filter(Boolean);
  const who = peopleLine(group.people, t);
  const latest = group.comments[0];

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[caption, who, ...counts].join(', ')}
      onPress={() => router.push({ pathname: '/post/[id]', params: { id: group.postId } })}
      className="flex-row items-start gap-3 py-3.5">
      {/* 동그라미가 하나든 둘이든 글자가 같은 줄에서 시작하게 폭을 고정 */}
      <View className="w-[60px] flex-row pt-0.5">
        {group.people.slice(0, 2).map((person, i) => (
          <UserAvatar
            key={person.id}
            name={person.displayName}
            uri={person.avatar}
            className={i ? 'border-background -ml-3 size-9 border-2' : 'border-background size-9 border-2'}
            textClassName="text-xs"
          />
        ))}
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-1.5">
          <Text className="shrink text-[15px] font-semibold" numberOfLines={1}>
            {caption}
          </Text>
          <Text className="text-muted-foreground text-[13px]">{when}</Text>
          {isNew ? <View accessibilityLabel={t('activity.new')} className="bg-primary size-2 rounded-full" /> : null}
        </View>
        <Text className="text-[15px]" numberOfLines={2}>
          {who}
          <Text className="text-muted-foreground text-[15px]">{counts.length ? ` · ${counts.join(' · ')}` : ''}</Text>
        </Text>
        {latest ? (
          <Text className="text-muted-foreground text-sm" numberOfLines={1}>
            <Text className="text-foreground text-sm font-semibold">{latest.person.displayName}</Text>
            {`  ${latest.text}`}
          </Text>
        ) : null}
      </View>
      {photo ? <Image source={photo} className="size-11 rounded-md" resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
    </Pressable>
  );
}
