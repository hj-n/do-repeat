import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

/**
 * 구역 제목 한 줄: 왼쪽에 제목(없어도 되는 구역은 옆에 작게 "선택"), 오른쪽에 추가 같은 버튼.
 */
export function SectionHeader({ title, optional, action }: { title: string; optional?: boolean; action?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View className="min-h-6 flex-row items-center gap-1.5">
      <Text variant="muted" className="font-medium">
        {title}
      </Text>
      {optional ? <Text className="text-muted-foreground/70 text-xs">{t('common.optional')}</Text> : null}
      <View className="flex-1" />
      {action}
    </View>
  );
}
