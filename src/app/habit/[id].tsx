import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PillTabs } from '@/components/pill-tabs';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { SlideIn } from '@/components/slide-in';
import { TopBar } from '@/components/top-bar';
import { Text } from '@/components/ui/text';
import { CoverPicker } from '@/features/habits/cover-picker';
import { coverOf } from '@/features/habits/habit-cover';
import { HabitTitleInput } from '@/features/habits/name-editor';
import { PlaceChanger } from '@/features/habits/place-changer';
import { RecordCalendar } from '@/features/habits/record-calendar';
import { QuestionEditor } from '@/features/questions/question-editor';
import { QuestionStats } from '@/features/stats/question-stats';
import { habitCategory } from '@/lib/categories';
import { habitTitle } from '@/lib/habits';
import { useAppStore, useHabit, useStreak } from '@/store/app-store';

type View_ = 'records' | 'settings';

/**
 * 반복 자세히: 제목(바로 수정) 아래 알약 스위치 [기록 | 설정]으로 화면을 바꿔요.
 * 기록: 연속 · 최고 · 총, 통계, 최근 기록(도장 달력) / 설정: 장소, 대표 사진, 기록 항목.
 * ?tab=settings로 열면 설정부터 (인증 화면의 "기록 항목 추가").
 */
export default function HabitScreen() {
  const { t } = useTranslation();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const habit = useHabit(id);
  const setHabitCover = useAppStore((s) => s.setHabitCover);
  const streak = useStreak(id ?? '');
  const [view, setView] = useState<View_>(tab === 'settings' ? 'settings' : 'records');
  if (!habit) return <Redirect href="/home" />;

  // 제목 아래: 분류 · 장소 이름 (장소가 있을 때만). 분류가 제목과 같으면(예: 운동) 장소만
  const category = t(`categories.${habitCategory(habit)}`);
  const subtitle = [category === habitTitle(habit, t) ? null : category, habit.place?.name].filter(Boolean).join(' · ');

  return (
    <Screen>
      {/* 이름이 바뀌면 입력칸을 새로 그려요 (key) */}
      <TopBar title={<HabitTitleInput key={habitTitle(habit, t)} habit={habit} />} subtitle={subtitle || undefined} />

      {/* 한 줄: 왼쪽 "연속 21일 · 최고 21일 · 총 26번"(연속만 파란색), 오른쪽 작은 [기록 | 설정] 스위치. 두 화면 모두 같은 자리 */}
      <View className="flex-row items-center gap-3">
        <Text className="text-muted-foreground flex-1 text-sm">
          {t('habit.current')}{' '}
          <Text className="text-primary text-sm font-semibold">{t('stats.loggedDays', { count: streak.current })}</Text>
          {` · ${t('habit.best')} `}
          <Text className="text-foreground text-sm font-semibold">{t('stats.loggedDays', { count: streak.best })}</Text>
          {` · ${t('habit.total')} `}
          <Text className="text-foreground text-sm font-semibold">{t('streak.times', { count: streak.total })}</Text>
        </Text>
        <PillTabs<View_>
          compact
          value={view}
          onValueChange={setView}
          options={[
            { value: 'records', label: t('habit.recordsGroup') },
            { value: 'settings', label: t('habit.settingsGroup') },
          ]}
        />
      </View>

      {view === 'settings' ? (
        // 설정: 장소, 기록 항목 (둘 다 없어도 돼요). 제목 줄은 각자 그려요 (오른쪽 [추가]). 오른쪽에서 밀려 들어와요
        <SlideIn key="settings" from={1}>
          <View className="gap-8">
            <PlaceChanger habit={habit} />
            <CoverPicker value={coverOf(habit)} onChange={(cover) => setHabitCover(habit.id, cover)} />
            <QuestionEditor habit={habit} />
          </View>
        </SlideIn>
      ) : (
        // 기록: 통계, 최근 기록. 왼쪽에서 밀려 들어와요
        <SlideIn key="records" from={-1}>
          <View className="gap-8">
            {/* 통계: 제목 줄 오른쪽 "14일 ⇅"으로 기간(14일 · 1개월 · 3개월 · 6개월 · 1년)을 골라요. 기록 항목이 없으면 안 보여요 */}
            <QuestionStats habit={habit} />

            <Section title={t('habit.recent')}>
              <RecordCalendar habit={habit} />
            </Section>
          </View>
        </SlideIn>
      )}
    </Screen>
  );
}

/** 구역: 제목 줄 + 내용 */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <SectionHeader title={title} />
      {children}
    </View>
  );
}
