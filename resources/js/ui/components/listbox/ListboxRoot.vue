<template>
  <RekaListboxRoot
    ref="listboxRootRef"
    v-model="selected"
    selection-behavior="replace"
    @keydown.capture="onKeydownCapture"
  >
    <RekaListboxContent ref="listboxContentRef" :class="$attrs.class">
      <slot />
    </RekaListboxContent>
  </RekaListboxRoot>
</template>

<script setup lang="ts" generic="T extends AcceptableValue = string">
import {
  type AcceptableValue,
  ListboxContent as RekaListboxContent,
  ListboxRoot as RekaListboxRoot,
} from 'reka-ui';
import { useTemplateRef } from 'vue';
import {
  keyBindings,
  type Control,
} from '@/clientScripts/advclientKeyBindings';

defineOptions({ inheritAttrs: false });

const selected = defineModel<T | null>({ default: null });

const listboxRootRef = useTemplateRef('listboxRootRef');
const listboxContentRef = useTemplateRef('listboxContentRef');

/**
 * Only the last row of a row-major grid can be ragged, so column count is
 * the number of leading elements sharing the first element's offsetTop.
 * A vertical list resolves to 1, a horizontal row to its item count.
 */
const getColumnCount = (elements: HTMLElement[]): number => {
  const firstRowTop = elements[0].offsetTop;
  const columns = elements.findIndex(
    element => element.offsetTop !== firstRowTop,
  );

  return columns === -1 ? elements.length : columns;
};

type Offsets = [row: number, column: number];

const isDisabled = (item: { ref: HTMLElement }): boolean =>
  item.ref.dataset.disabled === '';

const moveHighlight = (offsets: Offsets | undefined) => {
  const instance = listboxRootRef.value;
  if (!instance || !offsets) return;

  const [rowOffset, columnOffset] = offsets;

  const items = instance.getItems(true);

  const currentIndex: number = instance.highlightedElement
    ? items.findIndex(item => item.ref === instance.highlightedElement)
    : -1;

  if (currentIndex === -1) {
    const enabledItems = items.filter(item => !isDisabled(item));
    const isForward = rowOffset + columnOffset > 0;
    const first = isForward ? enabledItems[0] : enabledItems.at(-1);
    if (first) {
      instance.highlightItem(first.value);
    }
    return;
  }

  const columns = getColumnCount(items.map(item => item.ref));
  let column = currentIndex % columns;
  let targetIndex = currentIndex;

  // Disabled items keep their place in the grid, the highlight steps over them
  do {
    column += columnOffset;
    targetIndex += rowOffset * columns + columnOffset;
    if (
      column < 0 ||
      column >= columns ||
      targetIndex < 0 ||
      targetIndex >= items.length
    ) {
      return;
    }
  } while (isDisabled(items[targetIndex]));

  instance.highlightItem(items[targetIndex].value);
};

const navigation: { control: Control; offsets: Offsets }[] = [
  { control: 'MENU_NAVIGATE_DOWN', offsets: [1, 0] },
  { control: 'MENU_NAVIGATE_UP', offsets: [-1, 0] },
  { control: 'MENU_NAVIGATE_RIGHT', offsets: [0, 1] },
  { control: 'MENU_NAVIGATE_LEFT', offsets: [0, -1] },
];

const getNavigationOffsets = (event: KeyboardEvent) =>
  navigation.find(({ control }) => keyBindings.matches(control, event))
    ?.offsets;

/** Reka navigates on these itself, the controls decide instead */
const nativeNavigationKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

/** Keys from a nested layer, such as a menu in an item, are not for the list */
const isOwnEvent = (event: KeyboardEvent): boolean => {
  const content = listboxContentRef.value?.$el;
  const { target } = event;

  return (
    target === content ||
    (target instanceof Element &&
      target.matches('[role="option"]') &&
      target.closest('[role="listbox"]') === content)
  );
};

const onKeydownCapture = (event: KeyboardEvent) => {
  if (!isOwnEvent(event)) return;

  const offsets = getNavigationOffsets(event);
  if (!offsets && !nativeNavigationKeys.has(event.key)) return;

  event.preventDefault();
  event.stopPropagation();
  moveHighlight(offsets);
};
</script>
