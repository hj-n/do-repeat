import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { shrinkPhoto } from './shrink-photo';

/** 웹 미리보기에서 저장해 둘 사진 크기 (긴 변, px) */
const CHECK_IN_SIDE = 720;
const PROFILE_SIDE = 400;

export type PhotoResult =
  | { ok: true; uri: string }
  | { ok: false; reason: 'canceled' | 'denied' | 'error' };

/** Pick a profile photo from the library, cropped square on phones. */
export function pickProfilePhoto(): Promise<PhotoResult> {
  return pickSquarePhoto();
}

/** 반복의 대표 사진: 앨범에서 고르고, 휴대폰에서는 정사각형으로 잘라요 */
export function pickCoverPhoto(): Promise<PhotoResult> {
  return pickSquarePhoto();
}

async function pickSquarePhoto(): Promise<PhotoResult> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (result.canceled) return { ok: false, reason: 'canceled' };
    return { ok: true, uri: await shrinkPhoto(result.assets[0].uri, PROFILE_SIDE) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** The web preview has no camera, so it opens a file picker instead. */
export const usesFilePicker = Platform.OS === 'web';

/**
 * Take a check-in photo. On phones this opens the camera only (not the gallery),
 * so old photos can't be reused.
 */
export async function takeCheckInPhoto(): Promise<PhotoResult> {
  try {
    if (usesFilePicker) {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 0.7 });
      if (result.canceled) return { ok: false, reason: 'canceled' };
      return { ok: true, uri: await shrinkPhoto(result.assets[0].uri, CHECK_IN_SIDE) };
    }
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { ok: false, reason: 'denied' };
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.7 });
    return result.canceled ? { ok: false, reason: 'canceled' } : { ok: true, uri: result.assets[0].uri };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
