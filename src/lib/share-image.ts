/**
 * 공유 카드를 그림으로 저장해서 공유 창을 열어요 (인스타 스토리, 메시지 등).
 * 웹 미리보기용은 share-image.web.ts (브라우저 안에서는 파일 공유가 안 돼요).
 */
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export const canShareImages = true;

export async function shareCardImage(card: RefObject<ComponentRef<typeof View> | null>, dialogTitle: string): Promise<'shared' | 'unavailable' | 'error'> {
  try {
    if (!card.current || !(await Sharing.isAvailableAsync())) return 'unavailable';
    const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle });
    return 'shared';
  } catch {
    return 'error';
  }
}
