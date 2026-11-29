import type { Sprite } from '@/engine/Sprite';

export interface ItemSprite {
  name: string;
  image: Sprite;
  src: string;
  width: number;
  height: number;
}
