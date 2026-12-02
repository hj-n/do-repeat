import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type PillTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: { value: T; label: string }[];
};

/**
 * shadcn Tabs를 알약 모양 스위치로: 회색 바탕 위에 고른 쪽만 흰 알약 (색 없이).
 * 칸 너비는 같게 나눠요.
 */
export function PillTabs<T extends string>({ value, onValueChange, options }: PillTabsProps<T>) {
  return (
    <Tabs value={value} onValueChange={(v) => onValueChange(v as T)}>
      <TabsList className="h-10 w-full rounded-full p-1 web:w-full native:mr-0">
        {options.map((option) => (
          <TabsTrigger
            key={option.value}
            value={option.value}
            className={cn('h-full flex-1 rounded-full', option.value === value && 'shadow-sm')}>
            <Text className={cn('text-sm', option.value === value ? 'text-foreground font-semibold' : 'text-muted-foreground font-medium')}>
              {option.label}
            </Text>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
