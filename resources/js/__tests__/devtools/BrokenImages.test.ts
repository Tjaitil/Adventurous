import { beforeEach, describe, expect, test } from 'vitest';
import {
  brokenImages,
  clearBrokenImages,
  reportBrokenImage,
} from '@/devtools/BrokenImages';

describe('BrokenImages', () => {
  beforeEach(() => {
    clearBrokenImages();
  });

  test('lists each broken src once with every game piece id', () => {
    reportBrokenImage({ src: '/images/nope.png', gamePieceId: 0 });
    reportBrokenImage({ src: '/images/nope.png', gamePieceId: 7 });
    reportBrokenImage({ src: '/images/nope.png', gamePieceId: 0 });
    reportBrokenImage({ src: '/images/nope.png' });
    reportBrokenImage({ src: '/images/other.png' });

    expect(brokenImages.value).toEqual([
      { src: '/images/nope.png', gamePieceIds: [0, 7] },
      { src: '/images/other.png', gamePieceIds: [] },
    ]);
  });
});
