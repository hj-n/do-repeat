/** 웹 미리보기: 카드는 보여주지만, 그림으로 저장해 공유하는 건 휴대폰 앱에서만 돼요 */
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export const canShareImages = false;

export async function shareCardImage(_card: RefObject<ComponentRef<typeof View> | null>, _dialogTitle: string): Promise<'shared' | 'unavailable' | 'error'> {
  return 'unavailable';
}
