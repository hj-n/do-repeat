import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SafeAreaView } from '@/components/safe-area-view';
import { TopBar } from '@/components/top-bar';
import { Separator } from '@/components/ui/separator';
import { findPerson } from '@/data/sample-people';
import { PostCard } from '@/features/feed/post-card';
import { useMe, useMyPosts, visiblePostsOf } from '@/features/feed/use-feed';
import { habitTitle } from '@/lib/habits';
import { habitKey } from '@/lib/posts';
import { useFollowStatus } from '@/store/app-store';

/**
 * 한 사람의 게시물을 쭉 (인스타그램처럼): 프로필 격자에서 누른 칸의 게시물부터 보여요.
 * 위로 올리면 더 최근 것, 아래로 내리면 예전 것. 뒤로 가면 다시 격자예요.
 * author: "me" 또는 예시 사람 id, start: 처음 보여줄 게시물 id
 * habit: 프로필에서 반복 하나를 골라 들어왔으면 그 반복(habitKey)의 게시물만, 제목도 그 반복 이름
 */
export default function AuthorPostsScreen() {
  const { t } = useTranslation();
  const { author, start, habit } = useLocalSearchParams<{ author: string; start?: string; habit?: string }>();
  const isMe = author === 'me';
  const me = useMe();
  const mine = useMyPosts();
  const person = isMe ? undefined : findPerson(author);
  const following = useFollowStatus(author ?? '') === 'following';
  const all = isMe ? mine : person ? visiblePostsOf(person, following) : [];
  const posts = habit ? all.filter((p) => habitKey(p.habit) === habit) : all;
  const username = isMe ? me.username : (person?.username ?? '');

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // 누른 게시물 자리로 옮기기 전에는 감춰서, 맨 위에서 휙 내려가는 게 안 보이게
  const [ready, setReady] = useState(!start || !posts.some((p) => p.id === start));

  return (
    <SafeAreaView className="bg-background flex-1">
      <View className="w-full max-w-[480px] self-center px-6 pb-2 pt-4">
        <TopBar
          title={habit && posts[0] ? habitTitle(posts[0].habit, t) : t('profile.posts')}
          subtitle={`@${username}`}
          fallback={isMe ? '/profile' : '/feed'}
        />
      </View>
      <ScrollView ref={scroll} style={{ opacity: ready ? 1 : 0 }} contentContainerClassName="items-center px-6 pb-8 pt-2">
        <View className="w-full max-w-[480px]">
          {posts.map((post, i) => (
            <View
              key={post.id}
              onLayout={
                post.id === start && !ready
                  ? (e) => {
                      scroll.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: false });
                      setReady(true);
                    }
                  : undefined
              }>
              {i > 0 ? (
                <View className="py-5">
                  <Separator />
                </View>
              ) : null}
              <PostCard post={post} />
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
