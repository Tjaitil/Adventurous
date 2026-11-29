import { readonly, ref } from 'vue';

export interface BrokenImage {
  src: string;
  /** Game pieces using the image */
  gamePieceIds: number[];
}

const images = ref<BrokenImage[]>([]);

/** Images which failed to load, listed in the dev tools */
export const brokenImages = readonly(images);

export function reportBrokenImage({
  src,
  gamePieceId,
}: {
  src: string;
  gamePieceId?: number;
}): void {
  const ids = gamePieceId === undefined ? [] : [gamePieceId];
  const reported = images.value.find(image => image.src === src);

  if (!reported) {
    images.value.push({ src, gamePieceIds: ids });
    return;
  }
  reported.gamePieceIds.push(
    ...ids.filter(id => !reported.gamePieceIds.includes(id)),
  );
}

export function clearBrokenImages(): void {
  images.value = [];
}
