import '@/global.css';
// 장소 도착 알림의 백그라운드 작업은 앱이 시작될 때 맨 먼저 정의해야 해요
import '@/lib/arrival';

import { PortalHost } from '@rn-primitives/portal';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Uniwind } from 'uniwind';
import { SafeAreaProvider } from 'react-native-safe-area-context';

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
        {hydrated ? <ReminderSync /> : null}
        {hydrated ? (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background },
              animation: 'slide_from_right',
            }}
          />
        ) : (
          <View style={{ flex: 1, backgroundColor: theme.background }} />
        )}
        <PortalHost />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
