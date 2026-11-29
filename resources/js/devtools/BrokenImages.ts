import { readonly, ref } from 'vue';

export interface BrokenImage {
  /** Unset for images which don't belong to a game piece */
  gamePieceId?: number;
  src: string;
}

const images = ref<BrokenImage[]>([]);

/** Images which failed to load, listed in the dev tools */
export const brokenImages = readonly(images);

export function reportBrokenImage(image: BrokenImage): void {
  images.value.push(image);
}

export function clearBrokenImages(): void {
  images.value = [];
}
