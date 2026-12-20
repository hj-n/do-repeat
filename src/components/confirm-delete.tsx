import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Text } from '@/components/ui/text';

/**
 * 삭제 버튼을 감싸서, 누르면 바로 지우지 않고 "삭제할까요?"를 한 번 물어봐요.
 * 아래에 무엇을 지우는지(장소 이름, 질문 …)를 작게 보여줘요.
 */
export function ConfirmDelete({
  title,
  description,
  confirmLabel,
  onConfirm,
  children,
}: {
  title?: string;
  description?: string;
  /** 확인 버튼 글자 (기본: 삭제) */
  confirmLabel?: string;
  onConfirm: () => void;
  children: ReactElement;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="w-full max-w-xs self-center">
        <AlertDialogHeader className="items-center">
          <AlertDialogTitle className="text-center">{title ?? t('common.deleteConfirm')}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription className="text-center" numberOfLines={2}>
              {description}
            </AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        {/* 두 버튼을 같은 너비로 나란히 (버튼 글자 정렬이 흐트러지지 않게 감싸는 View로 너비를 나눠요) */}
        <AlertDialogFooter className="flex-row gap-2">
          <View className="flex-1">
            <AlertDialogCancel>
              <Text>{t('common.cancel')}</Text>
            </AlertDialogCancel>
          </View>
          <View className="flex-1">
            {/* 색 없이: 검정 버튼 (빨간색, 강조색 안 써요) */}
            <AlertDialogAction className="bg-foreground" onPress={onConfirm}>
              <Text className="text-background">{confirmLabel ?? t('common.delete')}</Text>
            </AlertDialogAction>
          </View>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
