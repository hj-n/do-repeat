import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { syncArrival } from '@/lib/arrival';
import { planReminders } from '@/lib/reminder-plan';
import { syncReminders, useNotificationTaps } from '@/lib/reminders';
import { toDateKey } from '@/lib/streak';
import { useAppStore } from '@/store/app-store';

/**
 * 화면에 보이지 않는 부품: 반복·인증·알림 설정이 바뀌거나 앱으로 돌아올 때마다
 * 알림을 다시 예약하고(오늘 한 반복은 빼고), 장소 지오펜스를 맞춰요. 알림을 누르면 인증 화면으로.
 */
export function ReminderSync() {
  const { t } = useTranslation();
  const habits = useAppStore((s) => s.habits);
  const checkIns = useAppStore((s) => s.checkIns);
  const reminders = useAppStore((s) => s.reminders);
  // 앱으로 돌아오면 시간이 흘렀으니 다시 계획해요 (자정이 지났을 수도 있어서)
  const [wakes, setWakes] = useState(0);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setWakes((n) => n + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const today = toDateKey();
    const plan = planReminders({ habits, checkIns, t });
    const done = habits.filter((h) => checkIns.some((c) => c.habitId === h.id && c.day === today)).map((h) => h.id);
    void syncReminders(plan, reminders.daily, done);
    void syncArrival(habits, reminders.arrival);
  }, [habits, checkIns, reminders, t, wakes]);

  useNotificationTaps();
  return null;
}
