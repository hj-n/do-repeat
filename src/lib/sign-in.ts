import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from './supabase';

export type Provider = 'kakao' | 'google';

/**
 * 앱 로그인: 브라우저 창에서 카카오·구글 로그인 → dorepeat://auth?code=… 로 돌아오면 그 code로 로그인을 마쳐요.
 * (아직 개발 빌드에서 확인 전이에요. dorepeat://** 는 Supabase Redirect URLs에 넣어 두었어요)
 */
export async function signInWith(provider: Provider): Promise<{ ok: boolean }> {
  const redirectTo = Linking.createURL('auth');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) return { ok: false };
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return { ok: false };
  const code = new URL(result.url).searchParams.get('code');
  if (!code) return { ok: false };
  const exchanged = await supabase.auth.exchangeCodeForSession(code);
  return { ok: !exchanged.error };
}
