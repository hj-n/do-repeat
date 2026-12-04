import type { ReactElement } from 'react';
import { FlatList, View } from 'react-native';
import type { Edge } from 'react-native-safe-area-context';

import { SafeAreaView } from '@/components/safe-area-view';
import { Separator } from '@/components/ui/separator';

type ListScreenProps<T> = {
  data: T[];
  renderItem: (item: T) => ReactElement;
  keyExtractor: (item: T) => string;
  /** 목록 위에 붙는 머리 부분 (제목, 프로필 등) */
  header?: ReactElement;
  /** 목록이 비었을 때 */
  empty?: ReactElement;
  edges?: Edge[];
  /** 항목 사이에 구분선을 그을지 ('tight': 위아래 여백 없이 선만, 항목이 자기 여백을 가질 때 / 'grid': 사진 격자처럼 2px 틈만) */
  divided?: boolean | 'tight' | 'grid';
  /** 이 두 항목 사이에는 구분선을 긋지 않아요 (예: "추천" 같은 작은 제목 앞뒤) */
  skipSeparator?: (leading: T, trailing: T) => boolean;
};

/** 긴 목록 화면 (피드, 프로필). 보이는 부분만 그려서 항목이 많아도 가볍습니다. */
export function ListScreen<T>({ data, renderItem, keyExtractor, header, empty, edges, divided = false, skipSeparator }: ListScreenProps<T>) {
  const skipAfter = (leading: T) => {
    const next = data[data.indexOf(leading) + 1];
    return next !== undefined && !!skipSeparator?.(leading, next);
  };
  return (
    <SafeAreaView edges={edges} className="bg-background flex-1">
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        contentContainerClassName="px-6 pb-8 pt-4"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header ? <Column className="mb-6 gap-4">{header}</Column> : undefined}
        ListEmptyComponent={empty ? <Column>{empty}</Column> : undefined}
        ItemSeparatorComponent={({ leadingItem }: { leadingItem?: T }) =>
          // 웹 목록은 뒤 항목을 안 넘겨줘서, 앞 항목 다음 것을 data에서 찾아요
          skipSeparator && leadingItem !== undefined && skipAfter(leadingItem) ? null : divided === 'grid' ? (
            <View className="h-0.5" />
          ) : divided ? (
            <Column className={divided === 'tight' ? undefined : 'py-5'}>
              <Separator />
            </Column>
          ) : (
            <View className="h-2" />
          )
        }
        renderItem={({ item }) => <Column>{renderItem(item)}</Column>}
      />
    </SafeAreaView>
  );
}

function Column({ children, className }: { children: ReactElement | ReactElement[] | null; className?: string }) {
  return <View className={`w-full max-w-[480px] self-center ${className ?? ''}`}>{children}</View>;
}
