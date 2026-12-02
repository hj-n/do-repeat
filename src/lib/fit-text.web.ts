import { clampToWidth } from './questions';

let context: CanvasRenderingContext2D | null = null;

/**
 * 입력칸 한 줄에 들어가는 데까지만 남겨요 (웹).
 * 입력칸의 실제 글꼴로 캔버스에서 너비를 재서 정확해요. 잴 수 없으면 어림값.
 */
export function fitText(text: string, maxPx: number, fontSize: number, input?: unknown): string {
  const node = input instanceof HTMLElement ? input : null;
  if (!context && typeof document !== 'undefined') context = document.createElement('canvas').getContext('2d');
  if (!context || !node) return clampToWidth(text, maxPx * 0.96, fontSize);
  const style = getComputedStyle(node);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const limit = node.clientWidth || maxPx;
  let out = '';
  for (const ch of text) {
    if (context.measureText(out + ch).width > limit - 1) break;
    out += ch;
  }
  return out;
}
