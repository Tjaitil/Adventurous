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
  getNavigationOffsets,
  getTargetIndex,
  type NavigationItem,
  type Offsets,
} from '@/ui/composables/gridNavigation';

defineOptions({ inheritAttrs: false });

const selected = defineModel<T | null>({ default: null });

const listboxRootRef = useTemplateRef('listboxRootRef');
const listboxContentRef = useTemplateRef('listboxContentRef');

const moveHighlight = (offsets: Offsets | undefined) => {
  const instance = listboxRootRef.value;
  if (!instance || !offsets) return;

  const items = instance.getItems(true);
  const navigationItems: NavigationItem[] = items.map(item => ({
    element: item.ref,
    disabled: item.ref.dataset.disabled === '',
  }));
  const currentIndex = items.findIndex(
    item => item.ref === instance.highlightedElement,
  );

  const targetIndex = getTargetIndex({
    items: navigationItems,
    currentIndex,
    offsets,
  });
  if (targetIndex !== undefined) {
    instance.highlightItem(items[targetIndex].value);
  }
};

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
