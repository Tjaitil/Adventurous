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

  test('lists every report in order', () => {
    const first = { gamePieceId: 0, src: '/images/nope.png' };
    const second = { src: '/images/other.png' };

    reportBrokenImage(first);
    reportBrokenImage(second);
    reportBrokenImage(first);

    expect(brokenImages.value).toEqual([first, second, first]);
  });
});
