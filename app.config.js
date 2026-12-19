/**
 * app.json 설정을 그대로 쓰고, GitHub Pages용 빌드에서만 주소 앞부분(baseUrl)을 붙여요.
 * Pages 주소는 https://hj-n.github.io/do-repeat/ 라서 EXPO_BASE_URL=/do-repeat 로 빌드해요
 * (scripts/deploy-pages.mjs). 미리보기와 앱 빌드는 이 값 없이 그대로예요.
 */
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});
