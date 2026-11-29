/** Phones keep the camera file as is. (The web version lives in shrink-photo.web.ts.) */
export async function shrinkPhoto(uri: string, _maxSide: number): Promise<string> {
  return uri;
}
