import type { ItemSprite } from '../types/ItemSprite';
import { AssetPaths } from './ImagePath';
import { Sprite } from '@/engine/Sprite';

export function makeSprite(
  name: string,
  width: number,
  height: number,
  src: string,
) {
  const image = new Sprite(width, height, AssetPaths.getImagePngPath(src));
  const spriteObject: ItemSprite = { name, image, src, width, height };
  return spriteObject;
}
