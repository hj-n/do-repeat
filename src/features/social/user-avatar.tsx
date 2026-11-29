import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type UserAvatarProps = { name: string; uri?: string; className?: string; textClassName?: string };

/** 프로필 사진, 없으면 이름 첫 글자 (shadcn Avatar + Image + Fallback) */
export function UserAvatar({ name, uri, className, textClassName }: UserAvatarProps) {
  return (
    <Avatar alt={name} className={cn('size-9', className)}>
      {uri ? <AvatarImage source={{ uri }} /> : null}
      <AvatarFallback className="bg-primary/10">
        <Text className={cn('text-primary text-sm font-bold', textClassName)}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
      </AvatarFallback>
    </Avatar>
  );
}
