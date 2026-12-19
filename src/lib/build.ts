/**
 * 어떤 빌드인지
 * - claude.ai 미리보기 (npm run preview:build): EXPO_PUBLIC_PREVIEW=1
 * - 개발 중 (npx expo start): __DEV__
 * - 실제 배포 (웹 npm run deploy:pages, 앱 출시): 둘 다 아니에요
 */
export const isPreviewBuild = process.env.EXPO_PUBLIC_PREVIEW === '1';

/**
 * 예시 사람·게시물·반응, "예시로 둘러보기", 설정 > 개발용, 광고 자리 글씨:
 * 미리보기와 개발 중에만 있어요. 실제 배포에는 없고, 예전에 넣은 예시 데이터도 지워요 (store/app-store.ts).
 */
export const showSamples = __DEV__ || isPreviewBuild;
