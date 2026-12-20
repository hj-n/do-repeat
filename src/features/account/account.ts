import type { Session } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';

import { serverEnabled } from '@/lib/build';
import { supabase } from '@/lib/supabase';
import { fetchMyProfile, flushSync, profileRow, pullMine, startSync, stopSync, syncNow } from '@/lib/sync';
import { useAppStore, type MyProfile } from '@/store/app-store';

/**
 * 계정 상태
 * - loading: 로그인 확인 중
 * - signedOut: 로그인 화면
 * - needsProfile: 로그인했지만 서버에 프로필이 없어요 → 처음 시작(프로필 단계)으로
 * - ready: 프로필 있음, 기록을 서버와 맞추는 중
 * - error: 서버에 못 닿았고 이 기기에 내 기록도 없어요 → 다시 시도
 * 미리보기(서버 없음)는 처음부터 ready예요.
 */
export type AccountStatus = 'loading' | 'signedOut' | 'needsProfile' | 'ready' | 'error';

export const useAccount = create<{ status: AccountStatus; userId?: string; provider?: string }>(() => ({
  status: serverEnabled ? 'loading' : 'ready',
}));

let started = false;
let current: string | null = null;

/** 앱이 시작할 때 한 번 (app/_layout.tsx) */
export function startAccount() {
  if (!serverEnabled || started) return;
  started = true;
  // 콜백 안에서 Supabase를 바로 기다리면 멈출 수 있어서(문서 권장) 한 박자 뒤에 처리해요
  supabase.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => void onSession(session), 0);
  });
  // 다시 화면에 오거나 온라인이 되면 바로 올리기
  AppState.addEventListener('change', (state) => {
    if (state === 'active') syncNow();
  });
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('online', syncNow);
}

async function onSession(session: Session | null) {
  const id = session?.user.id ?? null;
  if (!id) {
    if (current) {
      // 로그아웃: 이 기기의 기록을 지워요
      stopSync();
      useAppStore.getState().resetForSignOut();
    }
    current = null;
    useAccount.setState({ status: 'signedOut', userId: undefined, provider: undefined });
    return;
  }
  // 토큰만 새로 받은 경우
  if (id === current && useAccount.getState().status !== 'error') return;
  current = id;
  const provider = session?.user.app_metadata?.provider as string | undefined;
  useAccount.setState({ status: 'loading', userId: id, provider });
  await loadAccount(id);
}

/** 서버에서 내 프로필을 찾아 기록을 맞춰요 */
async function loadAccount(id: string) {
  const store = useAppStore.getState();
  // 다른 계정의 기록이 남아 있으면 지워요
  if (store.ownerId && store.ownerId !== id) store.resetForSignOut();
  try {
    const profile = await fetchMyProfile(id);
    if (current !== id) return;
    if (!profile) {
      useAccount.setState({ status: 'needsProfile' });
      return;
    }
    await pullMine(id, profile);
    if (current !== id) return;
    startSync(id);
    useAccount.setState({ status: 'ready' });
  } catch {
    if (current !== id) return;
    // 이 기기에 내 기록이 있으면 일단 그대로 쓰고, 잠시 뒤 다시 맞춰요
    if (useAppStore.getState().ownerId === id) {
      useAccount.setState({ status: 'ready' });
      setTimeout(() => current === id && void loadAccount(id), 30_000);
    } else {
      useAccount.setState({ status: 'error' });
    }
  }
}

/** 오류 화면의 다시 시도 */
export function retryAccount() {
  if (current) {
    useAccount.setState({ status: 'loading' });
    void loadAccount(current);
  }
}

/** 로그아웃: 남은 기록을 올린 뒤 로그아웃 (이 기기의 기록은 onSession에서 지워요) */
export async function signOut() {
  await flushSync();
  await supabase.auth.signOut();
}

/** 이 @아이디를 다른 사람이 쓰고 있나 */
export async function isUsernameTaken(username: string): Promise<boolean> {
  const me = useAccount.getState().userId;
  let query = supabase.from('profiles').select('id').eq('username', username);
  if (me) query = query.neq('id', me);
  const { data, error } = await query.limit(1);
  if (error) return false;
  return data.length > 0;
}

/**
 * 프로필 저장 (처음 시작 3단계, 프로필 편집). 아이디가 겹치면 'taken'.
 * 처음이면 서버에 프로필을 만들고 기록 맞추기를 시작해요 (이 기기의 반복·인증·사진이 올라가요).
 */
export async function saveProfileToServer(profile: MyProfile): Promise<'ok' | 'taken' | 'failed'> {
  const { status, userId } = useAccount.getState();
  if (!userId) return 'failed';
  const row = profileRow(userId, profile);
  // 이 기기 사진은 기록 맞추기에서 올려요 (여기서는 비워 두기)
  const avatar_url = row.avatar_url && /^https?:/.test(row.avatar_url) ? row.avatar_url : null;
  const { error } =
    status === 'needsProfile'
      ? await supabase.from('profiles').insert({ ...row, avatar_url })
      : await supabase.from('profiles').update({ username: row.username, display_name: row.display_name, bio: row.bio }).eq('id', userId);
  if (error) return error.code === '23505' ? 'taken' : 'failed';
  useAppStore.getState().updateProfile(profile);
  if (status === 'needsProfile') {
    try {
      await pullMine(userId, { ...profile, avatarUri: avatar_url ?? undefined });
    } catch {
      useAppStore.setState({ ownerId: userId });
    }
    // 사진은 이 기기 것을 다시 넣어서 올리게 해요
    useAppStore.getState().updateProfile({ avatarUri: profile.avatarUri });
    startSync(userId);
    useAccount.setState({ status: 'ready' });
  }
  return 'ok';
}
