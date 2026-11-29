import { afterEach, describe, expect, test, vi } from 'vitest';
import { GamePieces } from '@/clientScripts/gamePieces';
import viewport from '@/clientScripts/viewport';
import { Sprite } from '@/engine/Sprite';
import type { WorldMapData } from '@/types/Advclient';

function makeSprite(src: string, isBroken: boolean) {
  const sprite = new Sprite(32, 32, src);
  sprite.decode = vi.fn(() =>
    isBroken ? Promise.reject(new Error('broken')) : Promise.resolve(),
  );

  return sprite;
}

describe('GamePieces sprite loading', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('emits spriteLoadError only for the sprites which fail', async () => {
    const emit = vi.spyOn(GamePieces.events, 'emit');

    await GamePieces.loadSprites([
      { sprite: makeSprite('/images/nope.png', true), id: 4 },
      { sprite: makeSprite('/images/pole.png', false), id: 5 },
      { sprite: makeSprite('/images/other.png', true) },
    ]);

    expect(emit.mock.calls).toEqual([
      ['spriteLoadError', { src: '/images/nope.png', gamePieceId: 4 }],
      ['spriteLoadError', { src: '/images/other.png', gamePieceId: undefined }],
    ]);
  });

  test('loadAssets loads the world image and player sprites', () => {
    vi.spyOn(GamePieces.player, 'load').mockImplementation(() => {});
    vi.spyOn(GamePieces, 'loadDaqloonFightingArea').mockImplementation(
      () => {},
    );
    vi.spyOn(GamePieces, 'loadStaticPieces').mockImplementation(() => {});
    const loadSprites = vi.spyOn(GamePieces, 'loadSprites').mockResolvedValue();

    GamePieces.loadAssets(0, 0, { objects: [] } as unknown as WorldMapData);

    expect(loadSprites).toHaveBeenCalledWith([
      { sprite: viewport.worldImage },
      ...GamePieces.player.sprites.map(sprite => ({ sprite, id: 0 })),
    ]);
  });
});
