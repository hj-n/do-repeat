/**
 * 알림 계획 (어느 시각에 무슨 말로 물어볼지). 휴대폰에서 실제로 예약하는 건 reminders.ts예요.
 *
 * - 아침: 오전 7~10시 사이 아무 때나 한 번
 * - 저녁: 7시~9시 반 사이 한 번, 9시 반~11시 반 사이 한 번 (자정이 가까울수록 한 번 더)
 * - 그날 반복을 다 했으면 안 보내요. 오늘 이미 한 반복은 빼고 남은 것만 말해요
 *
 * 시각은 날짜마다 정해진 "무작위"라, 앱을 열 때마다 다시 계획해도 같은 시각이에요.
 */
import type { TFunction } from 'i18next';

import type { CheckIn, Habit } from '@/store/app-store';

import { habitTitle } from './habits';
import { addDays, summarizeStreak, toDateKey, type DateKey } from './streak';

export type ReminderKind = 'morning' | 'evening' | 'late';

export type PlannedReminder = {
  /** 예약 id: dr-plan-2026-11-30-evening */
  id: string;
  kind: ReminderKind;
  date: Date;
  title: string;
  body: string;
  /** 남은 반복이 하나면 누르면 바로 그 인증 화면으로 */
  habitId?: string;
};

export const PLAN_PREFIX = 'dr-plan-';

/** 알림 창 (자정부터 분) */
export const REMINDER_WINDOWS: Record<ReminderKind, [number, number]> = {
  morning: [7 * 60, 10 * 60],
  evening: [19 * 60, 21 * 60 + 30],
  late: [21 * 60 + 30, 23 * 60 + 30],
};

const KINDS: ReminderKind[] = ['morning', 'evening', 'late'];

/** 날짜와 종류로 정해지는 0 이상 1 미만의 수 */
function seeded(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

/** 그날 그 알림의 시각 */
export function reminderTime(day: DateKey, kind: ReminderKind): Date {
  const [start, end] = REMINDER_WINDOWS[kind];
  const minute = start + Math.floor(seeded(`${day}:${kind}`) * (end - start));
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, Math.floor(minute / 60), minute % 60);
}

type PlanInput = {
  habits: Habit[];
  checkIns: CheckIn[];
  t: TFunction;
  now?: Date;
  /** 며칠 치를 미리 예약할지 (앱을 열 때마다 다시 계획해요) */
  days?: number;
};

export function planReminders({ habits, checkIns, t, now = new Date(), days = 7 }: PlanInput): PlannedReminder[] {
  if (habits.length === 0) return [];
  const today = toDateKey(now);
  const plan: PlannedReminder[] = [];

  for (let offset = 0; offset < days; offset++) {
    const day = addDays(today, offset);
    const pending = habits.filter((h) => !checkIns.some((c) => c.habitId === h.id && c.day === day));
    if (pending.length === 0) continue;
    const names = pending.map((h) => habitTitle(h, t)).join(' · ');
    const only = pending.length === 1 ? pending[0] : undefined;

    for (const kind of KINDS) {
      const date = reminderTime(day, kind);
      if (date <= now) continue;
      let title: string;
      let body: string;
      if (kind === 'morning') {
        title = t('reminders.morningTitle');
        body = names;
      } else if (kind === 'evening') {
        if (only) {
          title = t('reminders.eveningOne', { habit: habitTitle(only, t) });
          // 오늘 알림에만 연속을 말해요 (내일 이후는 그때까지 어떻게 될지 몰라서)
          const streak =
            offset === 0 ? summarizeStreak(checkIns.filter((c) => c.habitId === only.id).map((c) => c.day), today).current : 0;
          body = streak > 0 ? t('reminders.keepStreak', { count: streak + 1 }) : t('reminders.eveningBody');
        } else {
          title = t('reminders.eveningMany', { count: pending.length });
          body = names;
        }
      } else {
        title = t('reminders.lateTitle');
        body = names;
      }
      plan.push({ id: `${PLAN_PREFIX}${day}-${kind}`, kind, date, title, body, habitId: only?.id });
    }
  }
  return plan;
}
