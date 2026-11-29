import { beforeEach, describe, expect, test, vi } from 'vitest';
import viewport from '@/clientScripts/viewport';

const drawImage = vi.fn();

const image = (complete: boolean, naturalWidth: number) =>
  ({ complete, naturalWidth }) as HTMLImageElement;

const broken = image(true, 0);
const loaded = image(true, 32);

describe('viewport draw guard', () => {
  beforeEach(() => {
    drawImage.mockClear();
    viewport.layer.world = {
      drawImage,
      fillRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
  });

  test('skips broken images', () => {
    viewport.worldImage = broken;

    viewport.drawBackground(0, 0);
    viewport.drawWorldImage(broken, 0, 0, 32, 32);
    viewport.drawWorldSprite(broken, 0, 0, 32, 32, 0, 0, 32, 32);

    expect(drawImage).not.toHaveBeenCalled();
  });

  test('draws loaded images', () => {
    viewport.worldImage = loaded;

    viewport.drawBackground(0, 0);
    viewport.drawWorldImage(loaded, 0, 0, 32, 32);
    viewport.drawWorldSprite(loaded, 0, 0, 32, 32, 0, 0, 32, 32);

    expect(drawImage).toHaveBeenCalledTimes(3);
  });
});

describe('viewport world image', () => {
  test('sets the map src and returns its load', async () => {
    const load = vi.fn(() => Promise.resolve());
    viewport.worldImage = { load } as unknown as typeof viewport.worldImage;

    await viewport.setImageWorldSrc('4.5');

    expect(viewport.worldImage.src).toBe('/images/4.5.png');
    expect(load).toHaveBeenCalledOnce();
  });
});
