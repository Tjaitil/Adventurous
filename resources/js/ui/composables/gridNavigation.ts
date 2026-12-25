import {
  keyBindings,
  type Control,
} from '@/clientScripts/advclientKeyBindings';

export type Offsets = [row: number, column: number];

export interface NavigationItem {
  element: HTMLElement;
  disabled: boolean;
}

const navigation: { control: Control; offsets: Offsets }[] = [
  { control: 'MENU_NAVIGATE_DOWN', offsets: [1, 0] },
  { control: 'MENU_NAVIGATE_UP', offsets: [-1, 0] },
  { control: 'MENU_NAVIGATE_RIGHT', offsets: [0, 1] },
  { control: 'MENU_NAVIGATE_LEFT', offsets: [0, -1] },
];

/** The row and column step of the menu control the event matches, if any */
export const getNavigationOffsets = (
  event: KeyboardEvent,
): Offsets | undefined =>
  navigation.find(({ control }) => keyBindings.matches(control, event))
    ?.offsets;

/**
 * Only the last row of a row-major grid can be ragged, so column count is
 * the number of leading elements sharing the first element's offsetTop.
 * A vertical list resolves to 1, a horizontal row to its item count.
 */
export const getColumnCount = (elements: HTMLElement[]): number => {
  const firstRowTop = elements[0].offsetTop;
  const columns = elements.findIndex(
    element => element.offsetTop !== firstRowTop,
  );

  return columns === -1 ? elements.length : columns;
};

/**
 * The index to move to from `currentIndex`, or undefined when there is none.
 * Disabled items keep their place in the grid, the move steps over them.
 * With nothing current (-1) the first enabled item is picked going forward,
 * the last one going backward.
 */
export const getTargetIndex = ({
  items,
  currentIndex,
  offsets,
}: {
  items: NavigationItem[];
  currentIndex: number;
  offsets: Offsets;
}): number | undefined => {
  const [rowOffset, columnOffset] = offsets;

  if (currentIndex === -1) {
    const enabledIndexes = items.flatMap((item, index) =>
      item.disabled ? [] : [index],
    );
    const isForward = rowOffset + columnOffset > 0;

    return isForward ? enabledIndexes[0] : enabledIndexes.at(-1);
  }

  const columns = getColumnCount(items.map(item => item.element));
  let column = currentIndex % columns;
  let targetIndex = currentIndex;

  do {
    column += columnOffset;
    targetIndex += rowOffset * columns + columnOffset;
    if (
      column < 0 ||
      column >= columns ||
      targetIndex < 0 ||
      targetIndex >= items.length
    ) {
      return undefined;
    }
  } while (items[targetIndex].disabled);

  return targetIndex;
};
