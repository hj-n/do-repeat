# Do Repeat

무엇이든 매일 반복하고, 위치나 사진으로 인증해서 연속 기록(N일 연속)을 쌓는 앱입니다.

지금은 **앱 기능과 디자인(화면)** 위주로 개발하고 있어요. 서버와 배포는 나중에 붙입니다.

## 기술

- [Expo](https://expo.dev) (React Native) + TypeScript: 코드 하나로 iOS, Android, 웹에서 실행됩니다.
- Expo Router: `src/app/` 폴더 안의 파일 하나가 화면 하나입니다.
- UI 컴포넌트: [React Native Reusables](https://github.com/founded-labs/react-native-reusables) (shadcn/ui의 React Native판). `src/components/ui/`에 있어요. **컴포넌트는 직접 만들지 않고 여기서 가져다 씁니다.**
- 스타일: [Uniwind](https://uniwind.dev) (React Native용 Tailwind CSS). `className="text-muted-foreground"`처럼 씁니다. 색은 `src/global.css`의 CSS 변수가 기준이에요.
- 아이콘: [lucide](https://lucide.dev). `src/lib/icons.ts`에 쓰는 아이콘만 등록해서 가져와요.
- 차트: [ggaction](https://ggaction.github.io/ggaction/)으로 그려 SVG로 받고, react-native-svg로 보여줘요.

## 폴더 구조

```
src/
  app/                    화면 (파일 = 화면 주소)
    index.tsx             시작: 반복이 있으면 홈, 없으면 온보딩
    onboarding/           1 무엇을 반복 → 2 인증 방법 → 3 장소 등록(위치) / 확인(사진)
    (tabs)/               아래 탭
      home.tsx            홈: 반복 목록 (N일 연속, 이번 주, 인증 버튼)
      feed.tsx            피드: 팔로잉 / 둘러보기
      profile.tsx         내 프로필: 팔로워·팔로잉, 공개 범위, 내 인증 기록
    check-in/[id].tsx     오늘 인증하기 (위치 / 사진) + 한마디 + 오늘의 질문
    habit/[id].tsx        반복 자세히: 장소·주소, 매일 질문 설정, 최근 기록
    post/[id].tsx         게시물 하나와 댓글
    user/[id].tsx         다른 사람 프로필 (비공개 계정은 잠김)
    discover.tsx          사람 찾기
    follows.tsx           내 팔로워 / 팔로잉 목록
    requests.tsx          받은 팔로우 요청
    profile-edit.tsx      이름, @아이디 바꾸기
    settings.tsx          공개 범위, 언어, 개발용 도구
  features/               화면을 이루는 큰 부품 (반복 카드, 인증 흐름, 피드 카드, 댓글, 팔로우)
  components/ui/          shadcn(React Native Reusables) 컴포넌트: Button, Text, Input, Tabs, Switch …
  components/             화면 틀 (Screen, ListScreen, TopBar 등)
  global.css              색 토큰 (shadcn 방식 CSS 변수)
  constants/theme.ts      같은 색의 JS 사본 (className을 못 쓰는 곳용)
  i18n/locales/           앱 문구: en.ts(영어), ko.ts(한국어)
  store/app-store.ts      앱 데이터 (지금은 기기에 저장, 나중에 서버로 교체)
  data/sample-people.ts   예시 사용자 8명과 그 게시물 (서버 연결 전까지)
  data/sample-history.ts  내 예시 데이터: 운동 21일, 독서 9일, 물 마시기 6일 연속
  data/sample-photos.ts   예시 사진 그림 (sample:이름 으로 저장해요)
  lib/                    연속 일수, 거리, 게시물, 위치·카메라
locales/                  iOS/Android 시스템 문구 (권한 안내 등) 번역
assets/sample/            예시 사용자의 사진 인증 그림
scripts/
  build-preview.mjs       웹 미리보기 빌드
```

- **디자인:** 색은 `src/global.css`에서 바꿔요(`src/constants/theme.ts`도 같은 값으로). 글자 크기·간격은 각 화면의 Tailwind 클래스로 정합니다.
- **색:** 바탕·글자·구분선은 Apple 시스템 회색 단계([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color))를 따르고, 대표 색은 파란색 하나만 써요. 설정처럼 고르기만 하는 화면은 색 없이 굵기와 체크로만 표시해요.
- **디자인 원칙:** 상자(테두리·배경 있는 카드)는 쓰지 않아요. 여백, 가는 구분선(`Divider`), 글자 크기와 굵기로만 나눕니다. 강조색은 화면의 주요 행동 하나와 연속 일수, 이번 주에 한 날에만 씁니다.
- **문구 원칙:** 짧게 씁니다. 한 단어로 되면 한 단어로 써요(예: "완료", "추가", "확인").
- **문구:** 화면에 보이는 글자는 모두 `src/i18n/locales/en.ts`와 `ko.ts`에 있어요. 문구를 추가하면 두 파일에 같은 키로 넣어야 하고, 하나라도 빠지면 타입 검사(`npx tsc --noEmit`)가 알려줍니다.
- **언어:** 기기 언어가 한국어면 한국어, 그 외에는 영어로 시작하고, 설정에서 바꿀 수 있어요.
- **연속 일수 표기:** "N일째" 대신 "N일 연속"이라고 써요. 오늘 아직 안 했을 때 "21일째"는 오늘이 21일째인지 헷갈리기 때문이에요. 홈과 도장은 큰 숫자 아래 작은 "일 연속", 피드는 "운동 · 21일 연속", 달성 게시물은 "운동 30일 연속 달성". 반복 자세히 화면 맨 위에 연속 · 최고 · 전체 일수가 나와요.
- **연속 기록 규칙:** 하루는 기기 시간 기준 자정부터 자정까지예요. 하루에 여러 번 인증해도 1번으로 세고, 하루라도 빠지면 다시 시작합니다(`src/lib/streak.ts`).
- **위치 인증:** 등록한 장소에서 150m 안이면 인증돼요. 실내 GPS 오차를 감안해 정확도만큼 여유를 줍니다(`src/lib/geo.ts`).
- **피드 게시물:** 자유 글이나 사람 사진 없이 두 종류만 있어요. 인증할 때마다 "인증 게시물"이, 7·30·50·100·200·365일(이후 100일마다)에 "달성 게시물"이 자동으로 만들어집니다(`src/lib/posts.ts`). 인증 게시물은 "운동 · 21일 연속 → 사진(작은 정사각형) → 한마디" 순서예요.
- **한마디·사진:** 인증할 때 100자 이내로 한마디를 남길 수 있어요. 사진 인증은 올리기 전에 쓰고, 위치 인증은 바로 인증된 뒤 성공 화면에서 한마디와 사진(선택)을 붙일 수 있어요.
- **장소 주소:** 위치를 저장하면 건물명과 주소를 찾아 보여줘요(iOS/Android 역지오코딩, 웹 미리보기는 예시 주소). 이름을 비워두면 건물명이 이름이 돼요. 주소는 나만 보고 피드에는 올라가지 않아요.
- **매일 질문:** 반복마다 질문을 5개까지 정할 수 있어요(예/아니오, 숫자+단위). 시각은 묻지 않아요(인증한 시각이 기록에 남아요). 인증하면 성공 화면에서 바로 답하고, 답은 나만 봐요. 홈에서 반복 이름을 누르면 설정 화면이 열려요.
- **통계:** 반복 자세히 화면에서 최근 14일을 보여줘요. 숫자 질문은 평균·최고·기록한 날·추세와 막대 그래프(점선 추세선, 막대를 누르면 그날 값), 예/아니오 질문은 "N일 중 M일"과 비율 막대예요.
- **프로필:** 사진(앨범에서 고르기)과 80자 이내 소개를 넣을 수 있어요.
- **좋아요·댓글:** 볼 수 있는 게시물이면 누구나 좋아요를 누르고 댓글(200자 이내)을 남길 수 있어요. 내 댓글은 지울 수 있어요.
- **공개 범위:** 비공개 계정은 승인한 팔로워만 볼 수 있어요. 인증 게시물과 달성 게시물은 각각 공개/비공개를 정할 수 있고, 비공개 게시물은 나만 봅니다. 비공개 계정을 공개로 바꾸면 대기 중인 요청은 모두 수락돼요.

## 화면 보기

### 1. claude.ai 미리보기 페이지 (설치 없이)

Claude Code 클라우드 세션에서 작업할 때는 화면을 바꿀 때마다 Claude가 웹 미리보기를 빌드해서 같은 주소의 claude.ai 페이지에 다시 올립니다. 휴대폰이나 PC 브라우저로 그 페이지를 열어두면 됩니다.

```bash
npm run preview:build   # preview/index.html 생성
```

처음 화면의 "예시 데이터로 둘러보기"를 누르면 연속 기록이 쌓인 반복 3개(운동 21일, 독서 9일, 물 마시기 6일 연속)로 바로 시작해요. 매일 질문의 답, 한마디, 사진이 들어 있어서 피드와 통계 그래프를 바로 볼 수 있어요. 이미 쓰고 있다면 설정 > 개발용 > "예시 데이터 넣기"를 누르세요(지금 반복과 인증은 예시로 바뀌어요). 이 링크는 웹 미리보기와 개발 빌드에서만 보여요.

미리보기 페이지에서는 브라우저 보안 때문에 실제 GPS나 카메라를 쓸 수 없어요. 위치는 흉내 내고(설정 > 개발용 도구 > 미리보기 위치에서 "장소 안/밖"을 바꿀 수 있어요), 사진은 파일에서 고릅니다. 고른 사진은 작게 줄여서 브라우저에 저장해요(최근 12장). 예시 사진 그림은 페이지 안에 들어 있어서 따로 불러오지 않아요.

### 2. 내 PC + 휴대폰에서 실시간으로 (저장하면 바로 반영)

PC에 [Node.js](https://nodejs.org)를 설치하고, 휴대폰에 **Expo Go** 앱을 설치한 다음:

```bash
git clone https://github.com/hj-n/do-repeat.git
cd do-repeat
npm install
npx expo start
```

터미널에 나오는 QR 코드를 휴대폰으로 찍으면 앱이 열립니다. 이 방법에서는 실제 GPS와 카메라가 동작해요. PC 브라우저로 보려면 터미널에서 `w`를 누르세요. PC와 휴대폰은 같은 Wi-Fi에 연결되어 있어야 합니다.

## 확인 명령

```bash
npx tsc --noEmit   # 타입 검사
npx expo lint      # 코드 스타일 검사
```
