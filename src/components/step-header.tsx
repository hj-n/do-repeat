import { View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { Progress } from '@/components/ui/progress';

type StepHeaderProps = {
  /** 지금 단계 (1부터) */
  step: number;
  total: number;
  /** 뒤로 가기를 보여줄지. 기본은 2단계부터 (1단계는 홈에서 "추가"로 들어온 경우만) */
  canGoBack?: boolean;
};

/** 온보딩 상단: 뒤로 가기 + 진행 막대 */
export function StepHeader({ step, total, canGoBack = step > 1 }: StepHeaderProps) {
  return (
    <View className="min-h-10 flex-row items-center gap-3">
      {/* 뒤로 갈 곳이 없으면 자리도 비우지 않아요 (막대가 글과 같은 줄에서 시작) */}
      {canGoBack ? <BackButton /> : null}
      <Progress value={(step / total) * 100} className="h-1 flex-1" indicatorClassName="bg-primary" />
    </View>
  );
}
