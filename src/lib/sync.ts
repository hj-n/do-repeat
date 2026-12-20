import { supabase } from '@/lib/supabase';
import { useAppStore, type CheckIn, type Habit, type MyProfile, type Place } from '@/store/app-store';

/**
 * 내 기록을 서버(Supabase)와 맞춰요.
 * - 로그인하면 pullMine(): 서버의 프로필·반복·인증을 받아 이 기기 기록과 합쳐요 (이 기기에만 있던 것은 남겨서 올려요)
 * - 그 뒤로는 기록이 바뀔 때마다 잠깐 기다렸다가 바뀐 것만 올려요 (startSync)
 * - 사진(인증 사진, 대표 사진, 프로필 사진)은 이 기기 사진이면 먼저 photos 저장소에 올리고 그 주소로 바꿔요
 * - 올리기에 실패하면(오프라인 등) 잠시 뒤 다시 해요. 마지막으로 올린 내용을 기억해서 바뀐 것만 보내요
 * 장소(좌표·주소)는 나만 보는 habit_places 표에 따로 둬요.
 */

type ProfileRow = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  is_private: boolean;
  check_in_visibility: 'public' | 'private';
  milestone_visibility: 'public' | 'private';
};
type HabitRow = { user_id: string; id: string; data: Omit<Habit, 'place'>; created_at: string };
type PlaceRow = { user_id: string; habit_id: string; place: Place };
type CheckInRow = { user_id: string; id: string; habit_id: string; day: string; data: CheckIn };

export function profileFromRow(row: ProfileRow): MyProfile {
  return {
    username: row.username,
    displayName: row.display_name,
    bio: row.bio ?? undefined,
    avatarUri: row.avatar_url ?? undefined,
    isPrivate: row.is_private,
    checkInVisibility: row.check_in_visibility,
    milestoneVisibility: row.milestone_visibility,
  };
}

/** 서버에 올리는 내용에는 아직 안 올린 이 기기 사진을 넣지 않아요 (올리고 나면 주소로 바뀌어서 다시 올라가요) */
const remote = (uri: string | undefined) => (isLocalPhoto(uri) ? undefined : uri);

export function profileRow(userId: string, p: MyProfile): ProfileRow {
  return {
    id: userId,
    username: p.username,
    display_name: p.displayName,
    bio: p.bio ?? null,
    avatar_url: remote(p.avatarUri) ?? null,
    is_private: p.isPrivate,
    check_in_visibility: p.checkInVisibility,
    milestone_visibility: p.milestoneVisibility,
  };
}

const habitRow = (userId: string, { place: _place, ...rest }: Habit): HabitRow => ({
  user_id: userId,
  id: rest.id,
  data: { ...rest, cover: remote(rest.cover) },
  created_at: rest.createdAt,
});
const checkInRow = (userId: string, c: CheckIn): CheckInRow => ({
  user_id: userId,
  id: c.id,
  habit_id: c.habitId,
  day: c.day,
  data: { ...c, photoUri: remote(c.photoUri) },
});

/** 마지막으로 서버와 맞춘 내용 (행 id → JSON) */
type Snapshot = { profile: string; habits: Map<string, string>; places: Map<string, string>; checkIns: Map<string, string> };
let snapshot: Snapshot | null = null;
let userId: string | null = null;
let unsubscribe: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;
let again = false;
let failures = 0;

const key = (value: unknown) => JSON.stringify(value);

/** 서버의 내 프로필 (없으면 null = 아직 가입 3단계 전) */
export async function fetchMyProfile(id: string): Promise<MyProfile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? profileFromRow(data as ProfileRow) : null;
}

/** 서버의 내 반복·인증을 받아 이 기기 기록과 합쳐요 */
export async function pullMine(id: string, profile: MyProfile): Promise<void> {
  const [habits, places, checkIns] = await Promise.all([
    supabase.from('habits').select('*').eq('user_id', id),
    supabase.from('habit_places').select('*').eq('user_id', id),
    supabase.from('check_ins').select('*').eq('user_id', id),
  ]);
  const failed = habits.error ?? places.error ?? checkIns.error;
  if (failed) throw failed;
  const placeOf = new Map((places.data as PlaceRow[]).map((r) => [r.habit_id, r.place]));
  const serverHabits = (habits.data as HabitRow[]).map((r) => {
    const place = placeOf.get(r.id);
    return { ...r.data, ...(place ? { place } : {}) } as Habit;
  });
  const serverCheckIns = (checkIns.data as CheckInRow[]).map((r) => r.data);

  useAppStore.getState().applyServerData({ ownerId: id, profile, habits: serverHabits, checkIns: serverCheckIns });
  // 서버에 있는 그대로를 기억해요: 이 기기에만 있던 것은 다음 올리기에서 올라가요
  snapshot = {
    profile: key(profileRow(id, profile)),
    habits: new Map((habits.data as HabitRow[]).map((r) => [r.id, key(habitRow(id, { ...r.data, place: undefined } as Habit))])),
    places: new Map((places.data as PlaceRow[]).map((r) => [r.habit_id, key(r)])),
    checkIns: new Map((checkIns.data as CheckInRow[]).map((r) => [r.id, key(checkInRow(id, r.data))])),
  };
}

/** 기록이 바뀌면 서버에 올리기 시작 (로그인하고 프로필이 있을 때) */
export function startSync(id: string) {
  // pullMine이 기억한 서버 내용은 그대로 써요 (바뀐 것만 올리게)
  const pulled = snapshot;
  stopSync();
  userId = id;
  snapshot = pulled ?? { profile: '', habits: new Map(), places: new Map(), checkIns: new Map() };
  unsubscribe = useAppStore.subscribe((state, prev) => {
    if (state.habits !== prev.habits || state.checkIns !== prev.checkIns || state.profile !== prev.profile) schedule(600);
  });
  schedule(0);
}

export function stopSync() {
  unsubscribe?.();
  unsubscribe = null;
  if (timer) clearTimeout(timer);
  timer = null;
  userId = null;
  snapshot = null;
  failures = 0;
}

/** 남은 것을 지금 올리고 끝날 때까지 기다려요 (로그아웃 전). 오래 걸리면 그만 기다려요 */
export async function flushSync(timeoutMs = 5000) {
  if (!userId) return;
  if (timer) clearTimeout(timer);
  timer = null;
  const run = (async () => {
    while (running) await new Promise((resolve) => setTimeout(resolve, 100));
    await push();
  })();
  await Promise.race([run, new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
}

/** 지금 바로 올리기 (화면에 다시 돌아왔을 때, 온라인이 됐을 때) */
export function syncNow() {
  if (userId) schedule(0);
}

function schedule(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void push();
  }, ms);
}

async function push() {
  if (!userId || !snapshot) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  const id = userId;
  try {
    // 사진을 못 올려도(연결 등) 나머지 기록은 올리고, 사진은 잠시 뒤 다시
    const photosOk = await uploadPhotos(id);
    if (id !== userId || !snapshot) return;
    const { profile, habits, checkIns } = useAppStore.getState();

    const pRow = profileRow(id, profile);
    if (key(pRow) !== snapshot.profile) {
      const { error } = await supabase.from('profiles').update(pRow).eq('id', id);
      if (error) throw error;
      snapshot.profile = key(pRow);
    }

    const changedHabits = habits.map((h) => habitRow(id, h)).filter((r) => snapshot!.habits.get(r.id) !== key(r));
    if (changedHabits.length) {
      const { error } = await supabase.from('habits').upsert(changedHabits);
      if (error) throw error;
      for (const r of changedHabits) snapshot.habits.set(r.id, key(r));
    }

    const placeRows = habits.flatMap((h): PlaceRow[] => (h.place ? [{ user_id: id, habit_id: h.id, place: h.place }] : []));
    const changedPlaces = placeRows.filter((r) => snapshot!.places.get(r.habit_id) !== key(r));
    if (changedPlaces.length) {
      const { error } = await supabase.from('habit_places').upsert(changedPlaces);
      if (error) throw error;
      for (const r of changedPlaces) snapshot.places.set(r.habit_id, key(r));
    }
    // 장소를 뺀 반복
    const withPlace = new Set(placeRows.map((r) => r.habit_id));
    const removedPlaces = [...snapshot.places.keys()].filter((habitId) => !withPlace.has(habitId));
    if (removedPlaces.length) {
      const { error } = await supabase.from('habit_places').delete().eq('user_id', id).in('habit_id', removedPlaces);
      if (error) throw error;
      for (const habitId of removedPlaces) snapshot.places.delete(habitId);
    }

    const changedCheckIns = checkIns.map((c) => checkInRow(id, c)).filter((r) => snapshot!.checkIns.get(r.id) !== key(r));
    if (changedCheckIns.length) {
      const { error } = await supabase.from('check_ins').upsert(changedCheckIns);
      if (error) throw error;
      for (const r of changedCheckIns) snapshot.checkIns.set(r.id, key(r));
    }
    if (!photosOk) throw new Error('photo upload pending');
    failures = 0;
  } catch (error) {
    failures += 1;
    console.warn('sync failed', error);
    // 10초, 30초, 1분 … 뒤에 다시
    if (id === userId) schedule(Math.min(60_000, 10_000 * failures * (failures > 1 ? 1.5 : 1)));
  } finally {
    running = false;
    if (again) {
      again = false;
      schedule(0);
    }
  }
}

/** 이 기기에만 있는 사진 (아직 안 올린 것) */
export const isLocalPhoto = (uri: string | undefined): uri is string =>
  !!uri && /^(data:|blob:|file:|content:|ph:|assets-library:)/.test(uri);

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** 사진 하나를 photos/<내 id>/… 에 올리고 주소를 돌려줘요. 사진을 더는 읽을 수 없으면(새로고침한 blob 등) null */
async function uploadPhoto(id: string, uri: string, name: string): Promise<string | null> {
  let response: Response;
  let body: ArrayBuffer;
  try {
    response = await fetch(uri);
    body = await response.arrayBuffer();
  } catch {
    return null;
  }
  const fromHeader = response.headers.get('content-type')?.split(';')[0];
  const fromName = /\.png$/i.test(uri) ? 'image/png' : /\.webp$/i.test(uri) ? 'image/webp' : 'image/jpeg';
  const type = fromHeader && EXT[fromHeader] ? fromHeader : fromName;
  const path = `${id}/${name}-${Date.now().toString(36)}.${EXT[type]}`;
  const { error } = await supabase.storage.from('photos').upload(path, body, { contentType: type });
  if (error) throw error;
  return supabase.storage.from('photos').getPublicUrl(path).data.publicUrl;
}

/** 아직 안 올린 사진을 올리고, 기록의 사진을 서버 주소로 바꿔요. 하나라도 못 올렸으면 false */
async function uploadPhotos(id: string): Promise<boolean> {
  try {
    await uploadAll(id);
    return true;
  } catch (error) {
    console.warn('photo upload failed', error);
    return false;
  }
}

async function uploadAll(id: string) {
  const store = useAppStore.getState();
  if (isLocalPhoto(store.profile.avatarUri)) {
    const uri = store.profile.avatarUri;
    const url = await uploadPhoto(id, uri, 'avatar');
    // 올리는 사이에 다른 사진으로 바꿨으면 그대로 둬요. 읽을 수 없는 사진은 빼요
    if (useAppStore.getState().profile.avatarUri === uri) useAppStore.getState().updateProfile({ avatarUri: url ?? undefined });
  }
  for (const habit of store.habits) {
    if (!isLocalPhoto(habit.cover)) continue;
    const uri = habit.cover;
    const url = await uploadPhoto(id, uri, `cover-${habit.id}`);
    // 읽을 수 없는 대표 사진은 분류의 기본 그림으로 (cover를 비워요)
    if (useAppStore.getState().habits.find((h) => h.id === habit.id)?.cover === uri) useAppStore.getState().setHabitCover(habit.id, url ?? '');
  }
  for (const checkIn of store.checkIns) {
    if (!isLocalPhoto(checkIn.photoUri)) continue;
    const uri = checkIn.photoUri;
    const url = await uploadPhoto(id, uri, `check-in-${checkIn.id}`);
    if (useAppStore.getState().checkIns.find((c) => c.id === checkIn.id)?.photoUri === uri) {
      useAppStore.getState().setCheckInPhoto(checkIn.id, url ?? undefined);
    }
  }
}
