import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * Supabase 연결 (로그인, 프로필, 반복·인증, 사진).
 * 주소와 공개 키(publishable)는 원래 앱에 들어가는 값이에요. 무엇을 읽고 쓸 수 있는지는
 * 서버의 행 보안 규칙이 정해요 (supabase/migrations). 비밀 키는 절대 앱에 넣지 않아요.
 * 다른 프로젝트를 쓰려면 EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY로 바꿔요.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://nylpywadmwiiflcwixil.supabase.co';
const PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_FKOp6OI9nA3hJ73AU9MK-w_oWmltQPe';

export const supabase = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
  auth: {
    // 로그인 상태는 기기에 남겨요 (웹은 브라우저 저장소)
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // 웹은 카카오·구글에서 돌아온 주소(?code=…)로 로그인을 마쳐요. 앱은 lib/sign-in.ts에서 직접
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

// 앱(iOS/Android)은 화면에 있을 때만 로그인 토큰을 새로 고쳐요 (Supabase 권장)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
