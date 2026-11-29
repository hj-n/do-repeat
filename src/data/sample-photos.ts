/**
 * Bundled sample photos (예시 사용자와 예시 데이터의 사진 인증 그림).
 * Sample check-ins store `sample:<name>` instead of a file path, so saved data stays small.
 */
import type { ImageSourcePropType } from 'react-native';

export const SAMPLE_PHOTOS = {
  books: require('@/assets/sample/books.png'),
  dumbbell: require('@/assets/sample/dumbbell.png'),
  water: require('@/assets/sample/water.png'),
  notebook: require('@/assets/sample/notebook.png'),
} satisfies Record<string, ImageSourcePropType>;

export type SamplePhotoName = keyof typeof SAMPLE_PHOTOS;

const PREFIX = 'sample:';

export const samplePhotoUri = (name: SamplePhotoName) => `${PREFIX}${name}`;

/** A check-in photo for <Image source>: a real file/URL, or a bundled sample */
export function photoSource(uri: string): ImageSourcePropType {
  if (uri.startsWith(PREFIX)) {
    const sample = SAMPLE_PHOTOS[uri.slice(PREFIX.length) as SamplePhotoName];
    if (sample) return sample;
  }
  return { uri };
}
