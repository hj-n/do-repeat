import { View } from 'react-native';

import { Text } from '@/components/ui/text';

/** 작은 이름표 + 굵은 값 (통계 요약 한 칸) */
export function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-muted-foreground text-xs">{label}</Text>
      <Text className="text-lg font-semibold">{value}</Text>
    </View>
  );
}
