import { clampToWidth } from './questions';

/**
 * 입력칸 한 줄에 들어가는 데까지만 남겨요 (휴대폰).
 * 글자 너비를 바로 잴 수 없어서 어림값으로 재고, 조금 여유를 둬요.
 * 웹은 fit-text.web.ts에서 실제 글꼴로 정확히 재요.
 */
export function fitText(text: string, maxPx: number, fontSize: number, _input?: unknown): string {
  return clampToWidth(text, maxPx * 0.96, fontSize);
}
