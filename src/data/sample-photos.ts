/**
 * Bundled sample photos (예시 사용자와 예시 데이터의 사진 인증 그림).
 * Sample check-ins store `sample:<name>` instead of a file path, so saved data stays small.
 */
import type { ImageSourcePropType } from 'react-native';

import type { CategoryId } from '@/lib/categories';
import type { PresetId } from '@/lib/habits';

export const SAMPLE_PHOTOS = {
  books: require('@/assets/sample/books.png'),
  dumbbell: require('@/assets/sample/dumbbell.png'),
  water: require('@/assets/sample/water.png'),
  notebook: require('@/assets/sample/notebook.png'),
  laptop: require('@/assets/sample/laptop.png'),
  sunrise: require('@/assets/sample/sunrise.png'),
  plant: require('@/assets/sample/plant.png'),
  palette: require('@/assets/sample/palette.png'),
  sneakers: require('@/assets/sample/sneakers.png'),
  yoga: require('@/assets/sample/yoga.png'),
  apple: require('@/assets/sample/apple.png'),
  latte: require('@/assets/sample/latte.png'),
  pencil: require('@/assets/sample/pencil.png'),
  moon: require('@/assets/sample/moon.png'),
  guitar: require('@/assets/sample/guitar.png'),
} satisfies Record<string, ImageSourcePropType>;

/** 예시 사람들의 프로필 사진 (`avatar:<이름>`으로 저장) */
export const SAMPLE_AVATARS = {
  girl: require('@/assets/avatars/girl.png'),
  cap: require('@/assets/avatars/cap.png'),
  bear: require('@/assets/avatars/bear.png'),
  bunny: require('@/assets/avatars/bunny.png'),
  cat: require('@/assets/avatars/cat.png'),
  shiba: require('@/assets/avatars/shiba.png'),
  frog: require('@/assets/avatars/frog.png'),
  penguin: require('@/assets/avatars/penguin.png'),
  avocado: require('@/assets/avatars/avocado.png'),
  daisy: require('@/assets/avatars/daisy.png'),
  latte: require('@/assets/avatars/latte.png'),
  mountain: require('@/assets/avatars/mountain.png'),
  sunset: require('@/assets/avatars/sunset.png'),
  wave: require('@/assets/avatars/wave.png'),
} satisfies Record<string, ImageSourcePropType>;

export type SampleAvatarName = keyof typeof SAMPLE_AVATARS;
const AVATAR_PREFIX = 'avatar:';
export const sampleAvatarUri = (name: SampleAvatarName) => `${AVATAR_PREFIX}${name}`;

export type SamplePhotoName = keyof typeof SAMPLE_PHOTOS;

const PREFIX = 'sample:';

export const samplePhotoUri = (name: SamplePhotoName) => `${PREFIX}${name}`;

/** 예시 기록에 붙일 그림: 반복 종류에 맞는 것 (직접 쓴 반복은 노트) */
export function samplePhotoFor(preset: PresetId | undefined): SamplePhotoName {
  switch (preset) {
    case 'reading':
      return 'books';
    case 'water':
      return 'water';
    case 'exercise':
    case 'walk':
      return 'dumbbell';
    default:
      return 'notebook';
  }
}

/** 분류마다 기본 대표 그림 (대표 사진을 안 고르면 이걸 써요) */
const COVER_BY_CATEGORY: Record<CategoryId, SamplePhotoName> = {
  exercise: 'dumbbell',
  health: 'water',
  reading: 'books',
  study: 'laptop',
  mind: 'sunrise',
  journal: 'notebook',
  life: 'plant',
  hobby: 'palette',
};

/** 대표 사진으로 고를 수 있는 그림 (분류 순서: 운동, 건강, 독서, 공부, 마음, 기록, 생활, 취미) */
export const COVER_CHOICES: SamplePhotoName[] = [
  'dumbbell', 'sneakers', 'yoga',
  'water', 'apple',
  'books',
  'laptop', 'pencil',
  'sunrise', 'moon',
  'notebook',
  'plant', 'latte',
  'palette', 'guitar',
];

export const defaultCover = (category: CategoryId) => samplePhotoUri(COVER_BY_CATEGORY[category]);

export const isSamplePhoto = (uri: string) => uri.startsWith(PREFIX);

/** A check-in photo for <Image source>: a real file/URL, or a bundled sample */
export function photoSource(uri: string): ImageSourcePropType {
  if (uri.startsWith(PREFIX)) {
    const sample = SAMPLE_PHOTOS[uri.slice(PREFIX.length) as SamplePhotoName];
    if (sample) return sample;
  }
  if (uri.startsWith(AVATAR_PREFIX)) {
    const avatar = SAMPLE_AVATARS[uri.slice(AVATAR_PREFIX.length) as SampleAvatarName];
    if (avatar) return avatar;
  }
  return { uri };
}
