/** 웹 미리보기: 브라우저 안에서는 휴대폰 알림을 걸 수 없어요. 계획(시각)은 설정 화면에서 볼 수 있어요 */
import type { PlannedReminder } from './reminder-plan';

export const remindersSupported = false;
export const arrivalId = (habitId: string) => `dr-arrive-${habitId}`;

export async function ensureNotificationPermission(_ask = true): Promise<boolean> {
  return false;
}

export async function syncReminders(_plan: PlannedReminder[], _enabled: boolean, _doneHabitIds: string[]): Promise<void> {}

export function useNotificationTaps() {}
