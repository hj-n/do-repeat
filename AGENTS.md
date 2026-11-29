This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## UI components (Do Repeat)

- **Do not hand-build UI components.** Use the shadcn/ui components for React Native from [React Native Reusables](https://github.com/founded-labs/react-native-reusables) (Uniwind variant), kept in `src/components/ui/`.
  - To add one: `npx @react-native-reusables/cli@latest add <name> --styling-library uniwind`, or copy `packages/registry/src/uniwind/components/ui/<name>.tsx` from that repo and change `@/registry/uniwind/...` imports to `@/components/ui/...` and `@/lib/utils`.
  - Local edits to these files are marked with a `Do Repeat:` or `Uniwind 1.x:` comment; keep them when updating a component.
- Style with Tailwind classes (`className`) through Uniwind. Colors are the CSS variables in `src/global.css` (`bg-primary`, `text-muted-foreground`, …). `src/constants/theme.ts` mirrors those values only for places that cannot take `className`.
- Icons: lucide, imported through `src/lib/icons.ts` (one path per icon, never from the `lucide-react-native` root).
- Charts: build them with [ggaction](https://ggaction.github.io/ggaction/) (`ggaction/basic` + `renderToSVG` from `ggaction/svg`), shown with `SvgXml` from react-native-svg. See `src/features/stats/daily-bar-chart.tsx`. Never import `ggaction/png`, `ggaction/pdf` or the MCP server in app code (Node-only).
- Design rules: no boxed cards; separate with spacing and `Separator`. Short copy. One accent color (`primary`), and none on settings-style screens (bold + check instead).
- All user-facing text goes through i18n (`src/i18n/locales/en.ts` and `ko.ts`, same keys).
