/** 웹 미리보기: 브라우저에서는 지오펜스와 알림을 쓸 수 없어서 켜고 끄기만 흉내 내요 */
import type { Habit } from '@/store/app-store';

export type ArrivalPermission = 'granted' | 'denied' | 'unsupported';

export async function requestArrivalPermission(): Promise<ArrivalPermission> {
  return 'granted';
}

export async function syncArrival(_habits: Habit[], _enabled: boolean): Promise<void> {}
