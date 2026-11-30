import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { requestArrivalPermission, type ArrivalPermission } from '@/lib/arrival';
import { formatClock } from '@/lib/dates';
import { planReminders } from '@/lib/reminder-plan';
import { ensureNotificationPermission, remindersSupported } from '@/lib/reminders';
import { toDateKey } from '@/lib/streak';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-store';

/** 설정 > 알림: 아침·저녁 알림, 장소에 도착하면 묻기. 오늘 언제 올지도 보여줘요 */
export function ReminderSettings() {
  const { t, i18n } = useTranslation();
  const reminders = useAppStore((s) => s.reminders);
  const setReminders = useAppStore((s) => s.setReminders);
  const habits = useAppStore((s) => s.habits);
  const checkIns = useAppStore((s) => s.checkIns);
  const hasPlace = habits.some((h) => h.method === 'location' && h.place);
  const [arrivalProblem, setArrivalProblem] = useState<Exclude<ArrivalPermission, 'granted'> | null>(null);

  // 오늘 남은 알림 시각 (예: 오늘 오후 8:13 · 오후 10:51)
  const today = useMemo(() => {
    const key = toDateKey();
    return planReminders({ habits, checkIns, t, days: 1 }).filter((p) => toDateKey(p.date) === key);
  }, [habits, checkIns, t]);

  const toggleDaily = async (daily: boolean) => {
    setReminders({ daily });
    if (daily) await ensureNotificationPermission();
  };

  const toggleArrival = async (arrival: boolean) => {
    setArrivalProblem(null);
    if (!arrival) return setReminders({ arrival: false });
    const result = await requestArrivalPermission();
    if (result !== 'granted') return setArrivalProblem(result);
    await ensureNotificationPermission();
    setReminders({ arrival: true });
  };

  return (
    <View>
      <Row
        id="daily-reminders"
        label={t('settings.dailyReminders')}
        note={t('settings.dailyRemindersNote')}
        checked={reminders.daily}
        onChange={toggleDaily}
      />
      {reminders.daily && habits.length > 0 ? (
        <Text variant="muted" className="pb-3 text-xs tabular-nums">
          {today.length
            ? t('settings.todayPlan', { times: today.map((p) => formatClock(p.date.toISOString(), i18n.language)).join(' · ') })
            : t('settings.todayAllDone')}
        </Text>
      ) : null}
      {hasPlace ? (
        <>
          <Separator />
          <Row
            id="arrival-reminders"
            label={t('settings.arrivalReminders')}
            note={t('settings.arrivalRemindersNote')}
            checked={reminders.arrival}
            onChange={toggleArrival}
          />
          {arrivalProblem ? (
            <View className="flex-row flex-wrap items-center gap-x-3 pb-3">
              <Text className="text-sm font-semibold">
                {arrivalProblem === 'denied' ? t('settings.arrivalDenied') : t('settings.arrivalUnsupported')}
              </Text>
              {arrivalProblem === 'denied' ? (
                <Button variant="link" className="h-auto px-0" onPress={() => Linking.openSettings()}>
                  <Text className="text-foreground">{t('common.openSettings')}</Text>
                </Button>
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}
      {!remindersSupported ? (
        <Text variant="muted" className="pb-1 text-xs">
          {t('settings.previewNoNotify')}
        </Text>
      ) : null}
    </View>
  );
}

/** 스위치 한 줄 (설정 화면이라 색 없이: 켜면 검정) */
function Row({
  id,
  label,
  note,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  note: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View className="flex-row items-center gap-4 py-3">
      <View className="flex-1 gap-0.5">
        <Label nativeID={id} onPress={() => onChange(!checked)}>
          {label}
        </Label>
        <Text variant="muted" className="text-xs">
          {note}
        </Text>
      </View>
      <Switch
        aria-labelledby={id}
        accessibilityLabel={label}
        checked={checked}
        onCheckedChange={onChange}
        className={cn(checked && 'bg-foreground')}
      />
    </View>
  );
}
