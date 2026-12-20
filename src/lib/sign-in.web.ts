import { supabase } from './supabase';

export type Provider = 'kakao' | 'google';

/**
 * 웹 로그인: 카카오·구글 화면으로 갔다가 지금 주소로 돌아와요 (?code=…).
 * 돌아오면 Supabase가 주소의 code로 로그인을 마쳐요 (lib/supabase.ts의 detectSessionInUrl).
 * 돌아올 주소는 Supabase의 Redirect URLs에 있어야 해요 (hyeonword.com/do-repeat/**, localhost).
 */
export async function signInWith(provider: Provider): Promise<{ ok: boolean }> {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
  return { ok: !error };
}
