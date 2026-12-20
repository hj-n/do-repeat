import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { LanguageSwitch } from '@/components/language-switch';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { signInWith, type Provider } from '@/lib/sign-in';

/**
 * 로그인: 카카오, Google. 버튼 색은 각 회사의 로그인 버튼 규칙을 따라요
 * (카카오: 노란 바탕 #FEE500 + 검은 말풍선, Google: 흰 바탕 + 색깔 G). 앱의 대표 색 규칙에서 예외예요.
 */
const KAKAO_YELLOW = '#FEE500';
const KAKAO_LABEL = 'rgba(0,0,0,0.85)';
const KAKAO_SYMBOL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" d="M12 3C6.48 3 2 6.48 2 10.8c0 2.78 1.86 5.22 4.66 6.6l-.95 3.48c-.08.3.26.54.52.37l4.13-2.74c.54.06 1.08.09 1.64.09 5.52 0 10-3.48 10-7.8S17.52 3 12 3z"/></svg>`;
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>`;

export function LoginScreen() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [failed, setFailed] = useState(false);

  const go = async (provider: Provider) => {
    setBusy(provider);
    setFailed(false);
    const result = await signInWith(provider);
    // 웹은 카카오·구글 화면으로 넘어가요. 돌아오지 못했을 때만 여기 남아요
    if (!result.ok) setFailed(true);
    setBusy(null);
  };

  return (
    <Screen
      footer={
        <View className="gap-3">
          <Button
            size="lg"
            accessibilityLabel={t('account.kakao')}
            disabled={!!busy}
            style={{ backgroundColor: KAKAO_YELLOW }}
            onPress={() => go('kakao')}>
            {busy === 'kakao' ? <ActivityIndicator color="#000" /> : <SvgXml xml={KAKAO_SYMBOL} width={18} height={18} />}
            <Text style={{ color: KAKAO_LABEL }}>{t('account.kakao')}</Text>
          </Button>
          <Button size="lg" variant="outline" accessibilityLabel={t('account.google')} disabled={!!busy} onPress={() => go('google')}>
            {busy === 'google' ? <ActivityIndicator /> : <SvgXml xml={GOOGLE_G} width={18} height={18} />}
            <Text>{t('account.google')}</Text>
          </Button>
          {failed ? <Text className="text-muted-foreground text-center text-sm">{t('account.signInFailed')}</Text> : null}
        </View>
      }>
      <View className="w-full flex-row justify-end">
        <LanguageSwitch />
      </View>
      <View className="w-full flex-1 justify-center">
        <Text className="text-5xl font-extrabold tracking-tight">Do Repeat</Text>
      </View>
    </Screen>
  );
}

/** 서버에 못 닿았을 때 (이 기기에 내 기록도 없을 때) */
export function AccountErrorScreen({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <Screen
      footer={
        <Button size="lg" onPress={onRetry}>
          <Text>{t('account.retry')}</Text>
        </Button>
      }>
      <View className="w-full flex-1 justify-center">
        <Text className="text-muted-foreground text-center">{t('account.offline')}</Text>
      </View>
    </Screen>
  );
}
