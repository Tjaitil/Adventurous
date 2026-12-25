<template>
  <RekaListboxItem
    :value="value"
    :disabled="disabled"
    :class="$attrs.class"
    @keydown="keepNestedKeys"
  >
    <slot />
  </RekaListboxItem>
</template>

<script setup lang="ts" generic="T extends AcceptableValue = string">
import { type AcceptableValue, ListboxItem as RekaListboxItem } from 'reka-ui';

defineOptions({ inheritAttrs: false });

interface Props {
  value: T;
  disabled?: boolean;
}

defineProps<Props>();

/** The item itself is the target of its own keys, anything else is nested */
const keepNestedKeys = (event: KeyboardEvent) => {
  if (event.target !== event.currentTarget) {
    event.stopImmediatePropagation();
  }
};
</script>
