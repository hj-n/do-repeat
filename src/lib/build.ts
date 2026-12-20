/**
 * 어떤 빌드인지
 * - claude.ai 미리보기 (npm run preview:build): EXPO_PUBLIC_PREVIEW=1. 서버 없이 이 브라우저에만 저장하고 예시 데이터가 있어요.
 * - 그 밖의 모든 빌드 (npx expo start, 웹 npm run deploy:pages, 앱): 로그인하고 서버(Supabase)에 저장해요.
 */
export const isPreviewBuild = process.env.EXPO_PUBLIC_PREVIEW === '1';

/**
 * 예시 사람·게시물·반응, "예시로 둘러보기", 설정 > 개발용, 광고 자리 글씨: 미리보기에만 있어요.
 * 실제 사용에는 없고, 예전에 넣은 예시 데이터도 지워요 (store/app-store.ts의 withoutSamples).
 */
export const showSamples = isPreviewBuild;

/** 로그인과 서버 저장 (미리보기만 빼고) */
export const serverEnabled = !isPreviewBuild;
