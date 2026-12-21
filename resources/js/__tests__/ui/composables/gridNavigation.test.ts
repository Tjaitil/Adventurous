import { describe, expect, test } from 'vitest';
import { mockGridLayout } from '@/__tests__/mocks/gridLayout';
import {
  getColumnCount,
  getNavigationOffsets,
  getTargetIndex,
  type NavigationItem,
  type Offsets,
} from '@/ui/composables/gridNavigation';

const DOWN: Offsets = [1, 0];
const UP: Offsets = [-1, 0];
const RIGHT: Offsets = [0, 1];
const LEFT: Offsets = [0, -1];

/** 'x' marks a disabled item */
const createItems = (layout: string, columns: number): NavigationItem[] => {
  const items = Array.from(layout).map(character => ({
    element: document.createElement('div'),
    disabled: character === 'x',
  }));
  mockGridLayout(
    items.map(item => item.element),
    columns,
  );
  return items;
};

describe('getColumnCount', () => {
  test.each([
    ['a list', 'abc', 1, 1],
    ['a row', 'abc', 3, 3],
    ['a grid', 'abcdef', 3, 3],
    ['a ragged last row', 'abcde', 3, 3],
  ])('%s', (_, layout, columns, expected) => {
    const items = createItems(layout, columns);

    expect(getColumnCount(items.map(item => item.element))).toBe(expected);
  });
});

describe('getTargetIndex', () => {
  test('moves down and up a list', () => {
    const items = createItems('abc', 1);

    expect(getTargetIndex({ items, currentIndex: 0, offsets: DOWN })).toBe(1);
    expect(getTargetIndex({ items, currentIndex: 2, offsets: UP })).toBe(1);
  });

  test('moves along a row', () => {
    const items = createItems('abc', 3);

    expect(getTargetIndex({ items, currentIndex: 0, offsets: RIGHT })).toBe(1);
    expect(getTargetIndex({ items, currentIndex: 2, offsets: LEFT })).toBe(1);
  });

  test('moves between rows of a grid within the column', () => {
    const items = createItems('abcdef', 3);

    expect(getTargetIndex({ items, currentIndex: 1, offsets: DOWN })).toBe(4);
    expect(getTargetIndex({ items, currentIndex: 5, offsets: UP })).toBe(2);
  });

  test('stops at the edges', () => {
    const items = createItems('abcdef', 3);

    expect(getTargetIndex({ items, currentIndex: 0, offsets: UP })).toBe(
      undefined,
    );
    expect(getTargetIndex({ items, currentIndex: 5, offsets: DOWN })).toBe(
      undefined,
    );
    expect(getTargetIndex({ items, currentIndex: 2, offsets: RIGHT })).toBe(
      undefined,
    );
    expect(getTargetIndex({ items, currentIndex: 3, offsets: LEFT })).toBe(
      undefined,
    );
  });

  test('does not move below a ragged last row', () => {
    const items = createItems('abcde', 3);

    expect(getTargetIndex({ items, currentIndex: 2, offsets: DOWN })).toBe(
      undefined,
    );
  });

  describe('with disabled items', () => {
    test('steps over one in a list', () => {
      const items = createItems('axc', 1);

      expect(getTargetIndex({ items, currentIndex: 0, offsets: DOWN })).toBe(2);
    });

    test('steps over one in a row', () => {
      const items = createItems('axc', 3);

      expect(getTargetIndex({ items, currentIndex: 0, offsets: RIGHT })).toBe(
        2,
      );
    });

    test('keeps the column after a disabled item', () => {
      const items = createItems('axcdef', 3);

      expect(getTargetIndex({ items, currentIndex: 0, offsets: DOWN })).toBe(3);
    });

    test('steps over one below in the same column', () => {
      const items = createItems('abcxefghi', 3);

      expect(getTargetIndex({ items, currentIndex: 0, offsets: DOWN })).toBe(6);
    });

    test('stays put when only disabled items follow', () => {
      const items = createItems('axx', 1);

      expect(getTargetIndex({ items, currentIndex: 0, offsets: DOWN })).toBe(
        undefined,
      );
    });
  });

  describe('with nothing current', () => {
    test('starts on the first enabled item going forward', () => {
      const items = createItems('xbc', 1);

      expect(getTargetIndex({ items, currentIndex: -1, offsets: DOWN })).toBe(
        1,
      );
      expect(getTargetIndex({ items, currentIndex: -1, offsets: RIGHT })).toBe(
        1,
      );
    });

    test('starts on the last enabled item going backward', () => {
      const items = createItems('abx', 1);

      expect(getTargetIndex({ items, currentIndex: -1, offsets: UP })).toBe(1);
      expect(getTargetIndex({ items, currentIndex: -1, offsets: LEFT })).toBe(
        1,
      );
    });

    test('finds nothing when every item is disabled', () => {
      const items = createItems('xx', 1);

      expect(getTargetIndex({ items, currentIndex: -1, offsets: DOWN })).toBe(
        undefined,
      );
    });
  });
});

describe('getNavigationOffsets', () => {
  test.each([
    ['ArrowDown', DOWN],
    ['ArrowUp', UP],
    ['ArrowRight', RIGHT],
    ['ArrowLeft', LEFT],
  ])('%s maps to its offsets', (key, offsets) => {
    expect(getNavigationOffsets(new KeyboardEvent('keydown', { key }))).toEqual(
      offsets,
    );
  });

  test('a key with no navigation control maps to nothing', () => {
    expect(
      getNavigationOffsets(new KeyboardEvent('keydown', { key: 'a' })),
    ).toBeUndefined();
  });
});
