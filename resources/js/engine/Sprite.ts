import { AssetPaths } from '@/clientScripts/ImagePath';

export class SpriteLoadError extends Error {
  constructor(readonly src: string) {
    super(`Failed to load sprite ${src}`);
  }
}

/**
 * Image which swaps to a fallback when it fails to load.
 *
 * Only use fields, no prototype methods: jsdom returns a plain
 * HTMLImageElement from the constructor.
 */
export class Sprite extends Image {
  /**
   * Resolves once the current src is decoded. Swaps to the fallback and
   * rejects with SpriteLoadError if it is broken.
   */
  readonly load: () => Promise<void>;

  constructor(
    width: number,
    height: number,
    src?: string,
    options: { fallbackSrc?: string } = {},
  ) {
    super(width, height);

    const fallbackSrc =
      options.fallbackSrc ?? AssetPaths.getImagePngPath('missing-sprite');

    this.load = async () => {
      const requestedSrc = this.getAttribute('src');
      if (!requestedSrc) {
        return;
      }
      try {
        await this.decode();
      } catch {
        // decode() also rejects when src is swapped while decoding
        if (this.getAttribute('src') !== requestedSrc) {
          return;
        }
        this.src = fallbackSrc;
        throw new SpriteLoadError(requestedSrc);
      }
    };

    if (src) {
      this.src = src;
    }
  }
}
