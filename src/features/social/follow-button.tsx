import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { Person } from '@/data/sample-people';
import { useAppStore, useFollowStatus } from '@/store/app-store';

/**
 * 팔로우 → (비공개 계정이면) 요청됨 → 팔로잉. 다시 누르면 취소/언팔로우.
 * quiet: 목록에 버튼이 여러 개일 때 대표 색 없이 회색으로 (둘러보기)
 */
export function FollowButton({ person, quiet = false }: { person: Person; quiet?: boolean }) {
  const { t } = useTranslation();
  const status = useFollowStatus(person.id);
  const follow = useAppStore((s) => s.follow);
  const unfollow = useAppStore((s) => s.unfollow);

  if (status === 'none') {
    return (
      <Button
        size="sm"
        variant={quiet ? 'secondary' : 'default'}
        className="rounded-full px-4"
        onPress={() => follow(person.id, person.isPrivate)}>
        <Text>{t('user.follow')}</Text>
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant={quiet ? 'ghost' : 'secondary'}
      className="rounded-full px-4"
      onPress={() => unfollow(person.id)}>
      <Text className={quiet ? 'text-muted-foreground' : undefined}>{status === 'requested' ? t('user.requested') : t('user.following')}</Text>
    </Button>
  );
}
