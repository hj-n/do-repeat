import { Redirect, useLocalSearchParams } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { PillTabs } from '@/components/pill-tabs';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { SlideIn } from '@/components/slide-in';
import { TopBar } from '@/components/top-bar';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { photoSource } from '@/data/sample-photos';
import { CoverPicker } from '@/features/habits/cover-picker';
import { coverOf } from '@/features/habits/habit-cover';
import { HabitTitleInput } from '@/features/habits/name-editor';
import { PlaceChanger } from '@/features/habits/place-changer';
import { QuestionEditor } from '@/features/questions/question-editor';
import { Figure } from '@/features/stats/figure';
import { QuestionStats } from '@/features/stats/question-stats';
import { formatClock, formatShortDay } from '@/lib/dates';
import { habitCategory } from '@/lib/categories';
import { habitTitle } from '@/lib/habits';
import { formatAnswer } from '@/lib/questions';
import { useAppStore, useHabit, useStreak } from '@/store/app-store';

const RECENT_COUNT = 7;

type View_ = 'records' | 'settings';

/**
 * 반복 자세히: 제목(바로 수정) 아래 알약 스위치 [기록 | 설정]으로 화면을 바꿔요.
 * 기록: 연속 · 최고 · 총, 통계, 최근 기록 / 설정: 장소, 대표 사진, 기록 항목.
 * ?tab=settings로 열면 설정부터 (인증 화면의 "기록 항목 추가").
 */
export default function HabitScreen() {
  const { t, i18n } = useTranslation();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const habit = useHabit(id);
  const checkIns = useAppStore((s) => s.checkIns);
  const setHabitCover = useAppStore((s) => s.setHabitCover);
  const streak = useStreak(id ?? '');
  const [view, setView] = useState<View_>(tab === 'settings' ? 'settings' : 'records');
  if (!habit) return <Redirect href="/home" />;

  const recent = checkIns
    .filter((c) => c.habitId === habit.id)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, RECENT_COUNT);
  const questions = habit.questions ?? [];
  // 제목 아래: 분류 · 장소 이름 (장소가 있을 때만). 분류가 제목과 같으면(예: 운동) 장소만
  const category = t(`categories.${habitCategory(habit)}`);
  const subtitle = [category === habitTitle(habit, t) ? null : category, habit.place?.name].filter(Boolean).join(' · ');

  return (
    <Screen>
      {/* 이름이 바뀌면 입력칸을 새로 그려요 (key) */}
      <TopBar title={<HabitTitleInput key={habitTitle(habit, t)} habit={habit} />} subtitle={subtitle || undefined} />

      <PillTabs<View_>
        value={view}
        onValueChange={setView}
        options={[
          { value: 'records', label: t('habit.recordsGroup') },
          { value: 'settings', label: t('habit.settingsGroup') },
        ]}
      />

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
        // 기록: 연속 · 최고 · 총, 통계, 최근 기록. 왼쪽에서 밀려 들어와요
        <SlideIn key="records" from={-1}>
          <View className="gap-8">
            <View className="flex-row gap-x-6">
              <Figure label={t('habit.current')} value={t('stats.loggedDays', { count: streak.current })} />
              <Figure label={t('habit.best')} value={t('stats.loggedDays', { count: streak.best })} />
              <Figure label={t('habit.total')} value={t('streak.times', { count: streak.total })} />
            </View>

            {questions.length > 0 ? (
              <Section title={`${t('stats.title')} · ${t('stats.range')}`}>
                <QuestionStats habit={habit} />
              </Section>
            ) : null}

            <Section title={t('habit.recent')}>
              {recent.length === 0 ? <Text className="text-muted-foreground text-sm">{t('habit.noRecords')}</Text> : null}
              {recent.map((c, i) => {
                const answered = questions.filter((q) => c.answers?.[q.id] !== undefined);
                if (c.bridged) {
                  // 광고로 이어간 날: 날짜와 한 줄만
                  return (
                    <Fragment key={c.id}>
                      {i > 0 ? <Separator /> : null}
                      <View className="flex-row items-baseline gap-2 py-3">
                        <Text className="text-muted-foreground text-sm font-semibold">{formatShortDay(c.day, i18n.language)}</Text>
                        <Text className="text-muted-foreground text-sm">{t('bridge.record')}</Text>
                      </View>
                    </Fragment>
                  );
                }
                return (
                  <Fragment key={c.id}>
                    {i > 0 ? <Separator /> : null}
                    <View className="flex-row gap-3 py-3">
                      <View className="flex-1 gap-1">
                        <View className="flex-row items-baseline gap-2">
                          <Text className="text-sm font-semibold">{formatShortDay(c.day, i18n.language)}</Text>
                          <Text className="text-muted-foreground text-sm tabular-nums">{formatClock(c.at, i18n.language)}</Text>
                        </View>
                        {answered.map((q) => (
                          <View key={q.id} className="flex-row gap-2">
                            <Text className="text-muted-foreground flex-1 text-sm">{q.text}</Text>
                            <Text className="text-sm font-semibold">{formatAnswer(q, c.answers![q.id], t)}</Text>
                          </View>
                        ))}
                        {c.note ? <Text className="text-sm">{c.note}</Text> : null}
                      </View>
                      {c.photoUri ? (
                        <Image
                          source={photoSource(c.photoUri)}
                          className="size-14 rounded-md"
                          resizeMode="cover"
                          accessibilityLabel={t('method.photo')}
                        />
                      ) : null}
                    </View>
                  </Fragment>
                );
              })}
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
