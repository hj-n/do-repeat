import { isWebPreview, usePreviewLocation, type PreviewPosition } from './location.web';

export type { PreviewPosition };

/** 웹 미리보기에서만: 흉내 낸 인증 위치(장소 안/밖)를 읽고 바꿔요. 실제 웹 주소에서는 null (진짜 GPS) */
export function usePreviewPosition() {
  const position = usePreviewLocation((s) => s.position);
  const setPosition = usePreviewLocation((s) => s.setPosition);
  return isWebPreview ? { position, setPosition } : null;
}
