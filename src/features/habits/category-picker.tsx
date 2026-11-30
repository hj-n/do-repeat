import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Toggle } from '@/components/ui/toggle';
import { CATEGORIES, type CategoryId } from '@/lib/categories';
import { Check } from '@/lib/icons';
import { cn } from '@/lib/utils';

/**
 * "분류 운동 · 바꾸기" 한 줄. 바꾸기를 누르면 분류 8개가 열려요.
 * 고르는 화면이라 색 없이 굵기와 체크로만 표시해요.
 */
export function CategoryPicker({ value, onChange }: { value: CategoryId; onChange: (category: CategoryId) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-2">
        <Text className="text-muted-foreground">{t('category.label')}</Text>
        <Text className="font-bold">{t(`categories.${value}`)}</Text>
        <Button
          variant="link"
          className="h-auto px-1 py-0"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((o) => !o)}>
          <Text>{t('category.change')}</Text>
        </Button>
      </View>
      {open ? (
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((id) => {
            const selected = id === value;
            return (
              <Toggle
                key={id}
                pressed={selected}
                onPressedChange={() => {
                  onChange(id);
                  setOpen(false);
                }}
                aria-label={t(`categories.${id}`)}
                className="bg-secondary hover:bg-secondary/80 active:bg-secondary/80 flex-row gap-1 rounded-full px-4">
                {selected ? <Icon as={Check} className="text-foreground size-4" /> : null}
                <Text
                  className={cn(
                    // Toggle passes its own classes to the text too; keep the text background clear
                    'text-secondary-foreground bg-transparent px-0',
                    selected ? 'font-bold' : 'font-normal'
                  )}>
                  {t(`categories.${id}`)}
                </Text>
              </Toggle>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
