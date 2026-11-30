/**
 * 휴대폰 알림 예약 (expo-notifications, 기기 안에서만 울리는 로컬 알림).
 * 무엇을 언제 보낼지는 reminder-plan.ts가 정하고, 여기서는 예약만 해요.
 * (웹 미리보기용은 reminders.web.ts: 아무것도 하지 않아요)
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { PLAN_PREFIX, type PlannedReminder } from './reminder-plan';

export const remindersSupported = true;

const CHANNEL = 'reminders';
/** 장소 도착 알림 id (arrival.ts가 예약하고, 인증하면 여기서 지워요) */
export const arrivalId = (habitId: string) => `dr-arrive-${habitId}`;

// 앱을 보고 있을 때도 알림을 위에 잠깐 보여줘요
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** 알림 권한 (처음 한 번만 물어봐요). Android는 채널이 있어야 권한 창이 떠요 */
export async function ensureNotificationPermission(ask = true): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Reminders',
        importance: AndroidImportance.DEFAULT,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.status === 'granted') return true;
    if (!ask || !current.canAskAgain) return false;
    const next = await Notifications.requestPermissionsAsync();
    return next.status === 'granted';
  } catch {
    return false;
  }
}

/** 예약해 둔 아침·저녁 알림을 지우고 새 계획대로 다시 예약해요. 오늘 이미 한 반복의 도착 알림도 지워요 */
export async function syncReminders(plan: PlannedReminder[], enabled: boolean, doneHabitIds: string[]): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.identifier.startsWith(PLAN_PREFIX) || doneHabitIds.some((id) => n.identifier === arrivalId(id)))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    if (!enabled || plan.length === 0) return;
    if (!(await ensureNotificationPermission())) return;
    for (const item of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: item.id,
        content: { title: item.title, body: item.body, data: item.habitId ? { habitId: item.habitId } : {} },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.date, channelId: CHANNEL },
      });
    }
  } catch {
    // 알림을 못 걸어도 앱은 그대로 써요
  }
}

/** 알림을 누르면: 반복이 하나면 그 인증 화면, 아니면 홈 */
export function useNotificationTaps() {
  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const habitId = response?.notification.request.content.data?.habitId;
      if (!response) return;
      if (typeof habitId === 'string') router.push({ pathname: '/check-in/[id]', params: { id: habitId } });
      else router.navigate('/home');
      Notifications.clearLastNotificationResponse();
    };
    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);
}
