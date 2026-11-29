import { describe, expect, test, vi } from 'vitest';
import { Sprite, SpriteLoadError } from '@/engine/Sprite';

/** jsdom has no decode() */
function makeSprite(decode: () => Promise<void>, fallbackSrc?: string) {
  const sprite = new Sprite(32, 32, '/images/pole.png', { fallbackSrc });
  sprite.decode = vi.fn(decode);

  return sprite;
}

const broken = () => Promise.reject(new Error('broken'));

describe('Sprite', () => {
  test('sets size and src', () => {
    const sprite = new Sprite(40, 24, '/images/pole.png');

    expect([sprite.width, sprite.height]).toEqual([40, 24]);
    expect(sprite.getAttribute('src')).toBe('/images/pole.png');
  });

  test('leaves src unset when not given', () => {
    const sprite = new Sprite(32, 32);

    expect(sprite.getAttribute('src')).toBeNull();
  });

  test('keeps the src when it loads', async () => {
    const sprite = makeSprite(() => Promise.resolve());

    await expect(sprite.load()).resolves.toBeUndefined();
    expect(sprite.getAttribute('src')).toBe('/images/pole.png');
  });

  test('skips sprites without src', async () => {
    const sprite = new Sprite(32, 32);
    sprite.decode = vi.fn(broken);

    await sprite.load();

    expect(sprite.decode).not.toHaveBeenCalled();
  });

  test('swaps to the missing image and rejects with the broken src', async () => {
    const sprite = makeSprite(broken);

    await expect(sprite.load()).rejects.toEqual(
      new SpriteLoadError('/images/pole.png'),
    );
    expect(sprite.getAttribute('src')).toBe('/images/missing-sprite.png');
  });

  test('accepts a custom fallback', async () => {
    const sprite = makeSprite(broken, '/images/other.png');

    await expect(sprite.load()).rejects.toBeInstanceOf(SpriteLoadError);
    expect(sprite.getAttribute('src')).toBe('/images/other.png');
  });

  test('ignores a failure when src was swapped while decoding', async () => {
    const sprite = makeSprite(broken);

    const loading = sprite.load();
    sprite.src = '/images/new.png';

    await expect(loading).resolves.toBeUndefined();
    expect(sprite.getAttribute('src')).toBe('/images/new.png');
  });
});
