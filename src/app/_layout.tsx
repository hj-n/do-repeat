import '@/global.css';
// 장소 도착 알림의 백그라운드 작업은 앱이 시작될 때 맨 먼저 정의해야 해요
import '@/lib/arrival';

import { PortalHost } from '@rn-primitives/portal';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Uniwind } from 'uniwind';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { retryAccount, startAccount, useAccount } from '@/features/account/account';
import { AccountErrorScreen, LoginScreen } from '@/features/account/login-screen';
import { ReminderSync } from '@/features/reminders/reminder-sync';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { resolveLanguage } from '@/i18n'; // also sets up translations
import { useAppStore, useStoreHydrated } from '@/store/app-store';

export default function RootLayout() {
  const scheme = useColorScheme();
  const theme = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const hydrated = useStoreHydrated();
  const language = useAppStore((s) => s.language);
  const { i18n } = useTranslation();
  // 로그인 상태 (미리보기는 늘 ready): 로그인 전엔 로그인 화면만, 확인 중엔 빈 화면
  const account = useAccount((s) => s.status);

  useEffect(() => {
    if (hydrated) startAccount();
  }, [hydrated]);

  // className 색(라이트/다크)을 앱의 색 모드와 맞춤 (웹 미리보기의 data-theme까지 따라감)
  useEffect(() => {
    Uniwind.setTheme(scheme === 'dark' ? 'dark' : 'light');
  }, [scheme]);

  // 저장된 언어 설정(기기 언어 / English / 한국어)을 적용
  useEffect(() => {
    const next = resolveLanguage(language);
    if (i18n.language !== next) i18n.changeLanguage(next);
  }, [language, i18n]);

  return (
    <SafeAreaProvider>
      <ThemeProvider
        value={{
          ...base,
          colors: { ...base.colors, background: theme.background, primary: theme.accent },
        }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {hydrated && account === 'ready' ? <ReminderSync /> : null}
        {!hydrated || account === 'loading' ? (
          <View style={{ flex: 1, backgroundColor: theme.background }} />
        ) : account === 'signedOut' ? (
          <LoginScreen />
        ) : account === 'error' ? (
          <AccountErrorScreen onRetry={retryAccount} />
        ) : (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
              animation: 'slide_from_right',
            }}
          />
        )}
        {hydrated && account === 'needsProfile' ? <NeedsProfileRedirect /> : null}
        <PortalHost />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/**
 * 로그인했지만 서버에 프로필이 없으면 처음 시작으로: 이 기기에 반복이 있으면 프로필 단계, 없으면 1단계부터.
 * (처음 시작 화면 안에서는 그대로 둬요)
 */
function NeedsProfileRedirect() {
  const pathname = usePathname();
  const hasHabits = useAppStore((s) => s.habits.length > 0);
  useEffect(() => {
    if (pathname.startsWith('/onboarding')) return;
    router.replace(hasHabits ? '/onboarding/profile' : '/onboarding');
  }, [pathname, hasHabits]);
  return null;
}
