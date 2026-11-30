/**
 * 장소에 도착하면 묻기 (휴대폰만).
 * 등록한 장소들을 지오펜스로 걸어두고, 들어가면 20분 뒤 "운동 인증할까요?" 알림을 예약해요.
 * 그 전에 나오면 예약을 지워요. 오늘 이미 했으면 묻지 않아요.
 *
 * 위치를 "항상 허용"해야 하고, iOS는 개발 빌드에서만 동작해요 (Expo Go 불가).
 * 이 파일은 앱 맨 처음(app/_layout.tsx)에 불러와야 해요: 백그라운드 작업은 맨 위에서 정의해야 하거든요.
 */
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import i18n, { resolveLanguage } from '@/i18n';
import { useAppStore, type Habit } from '@/store/app-store';

import { habitTitle } from './habits';
import { arrivalId } from './reminders';
import { toDateKey } from './streak';

export const ARRIVAL_TASK = 'do-repeat-arrival';
/** 이만큼 머물면 물어봐요 */
const DWELL_SECONDS = 20 * 60;
/** iOS는 한 앱이 동시에 20곳까지만 지켜볼 수 있어요 */
const MAX_REGIONS = 20;

type GeofenceEvent = { eventType: Location.GeofencingEventType; region: Location.LocationRegion };

TaskManager.defineTask<GeofenceEvent>(ARRIVAL_TASK, async ({ data, error }) => {
  if (error || !data?.region?.identifier) return;
  const habitId = data.region.identifier;
  if (data.eventType === Location.GeofencingEventType.Exit) {
    await Notifications.cancelScheduledNotificationAsync(arrivalId(habitId)).catch(() => {});
    return;
  }
  if (data.eventType !== Location.GeofencingEventType.Enter) return;
  // 앱이 꺼져 있다가 이 일로 깨어났으면 저장된 기록부터 불러와요
  await useAppStore.persist.rehydrate();
  const state = useAppStore.getState();
  const habit = state.habits.find((h) => h.id === habitId);
  if (!state.reminders.arrival || !habit) return;
  if (state.checkIns.some((c) => c.habitId === habitId && c.day === toDateKey())) return;
  const t = i18n.getFixedT(resolveLanguage(state.language));
  await Notifications.scheduleNotificationAsync({
    identifier: arrivalId(habitId),
    content: {
      title: t('reminders.arrivalTitle', { habit: habitTitle(habit, t) }),
      body: t('reminders.arrivalBody'),
      data: { habitId },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: DWELL_SECONDS, channelId: 'reminders' },
  }).catch(() => {});
});

export type ArrivalPermission = 'granted' | 'denied' | 'unsupported';

/** 켤 때 한 번: 위치(사용 중) → 위치(항상) 순서로 물어봐요 */
export async function requestArrivalPermission(): Promise<ArrivalPermission> {
  try {
    const foreground = await Location.requestForegroundPermissionsAsync();
    if (foreground.status !== 'granted') return 'denied';
    const background = await Location.requestBackgroundPermissionsAsync();
    return background.status === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

/** 위치 반복의 장소들로 지오펜스를 다시 걸거나(켜짐), 모두 멈춰요(꺼짐) */
export async function syncArrival(habits: Habit[], enabled: boolean): Promise<void> {
  try {
    const regions: Location.LocationRegion[] = habits
      .filter((h) => h.method === 'location' && h.place)
      .slice(0, MAX_REGIONS)
      .map((h) => ({
        identifier: h.id,
        latitude: h.place!.latitude,
        longitude: h.place!.longitude,
        // 너무 작으면 도착을 놓쳐서 100m보다 작게는 안 해요
        radius: Math.max(100, h.place!.radius),
        notifyOnEnter: true,
        notifyOnExit: true,
      }));
    const started = await Location.hasStartedGeofencingAsync(ARRIVAL_TASK);
    if (!enabled || regions.length === 0) {
      if (started) await Location.stopGeofencingAsync(ARRIVAL_TASK);
      return;
    }
    const background = await Location.getBackgroundPermissionsAsync();
    if (background.status !== 'granted') return;
    // 다시 부르면 지켜볼 장소 목록이 새것으로 바뀌어요
    await Location.startGeofencingAsync(ARRIVAL_TASK, regions);
  } catch {
    // 지원하지 않는 환경(Expo Go 등)에서는 조용히 넘어가요
  }
}
