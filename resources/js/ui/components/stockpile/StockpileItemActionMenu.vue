<template>
  <div
    id="stck_menu"
    ref="popoverRef"
    popover="auto"
    class="fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0"
    @beforetoggle="handleBeforeToggle"
  >
    <div
      v-if="stockpileStore.menu.isOpen"
      role="menu"
      :aria-label="t('stockpile action menu')"
      class="z-30 w-36 max-w-[130px] overflow-hidden rounded-md border-2 border-stone-600 bg-stone-700 py-2 text-center text-xs text-white drop-shadow-xl"
      tabindex="-1"
      @click.stop
      @keydown="handleKeydown"
    >
      <p id="stck-current-item" class="mt-0 mb-2 font-bold">
        {{ selectedMenuItemLabel }}
      </p>
      <ul id="stck-menu-option-list" class="z-50">
        <template v-if="!showCustomAmountInput">
          <li
            v-for="option in menuOptions"
            :key="option.label"
            class="bg-primary-750 w-auto cursor-pointer p-1 hover:bg-stone-600"
          >
            <button
              ref="menuItemRefs"
              role="menuitem"
              tabindex="-1"
              class="w-full"
              @click="onSelect(option.value)"
            >
              {{ option.label }}
            </button>
          </li>
        </template>

        <li
          v-else
          class="bg-primary-750 w-auto p-1"
          role="menuitem"
          tabindex="-1"
        >
          <input
            id="stck_menu_custom_amount"
            v-model="customAmount"
            tabindex="-1"
            class="custom-input w-full border-0 bg-transparent p-0 text-center text-xs"
            type="number"
            min="1"
            :placeholder="menuCustomLabel"
            @keydown="handleInputKeydown"
            @keydown.enter.stop="handleCustomAmountEnter"
          />
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useItemActionMenuStore } from '@/ui/stores/ItemActionMenuStore';
import { jsUcWords } from '@/utilities/uppercase';
import {
  computed,
  nextTick,
  ref,
  useTemplateRef,
  onUnmounted,
  watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { handleArrowKeys } from '@/utilities/arrowKeyNavigation';
import { focusGameSurface } from '@/ui/composables/focusGameSurface';

type action = number | 'all';

const emit = defineEmits<{
  (e: 'select', amount: action): void;
}>();

const { t } = useI18n();

const stockpileStore = useItemActionMenuStore();
const popoverEl = useTemplateRef<HTMLElement>('popoverRef');
const menuItemEls = useTemplateRef<HTMLButtonElement[]>('menuItemRefs');

const showCustomAmountInput = ref<boolean>(false);

const resetMenu = () => {
  showCustomAmountInput.value = false;
  customAmount.value = null;
};

const MENU_OFFSET_Y = 20;

const positionPopover = (popover: HTMLElement): void => {
  const anchor = stockpileStore.anchorTarget;
  if (!anchor) {
    return;
  }

  const { left, top } = anchor.getBoundingClientRect();
  const { offsetWidth, offsetHeight } = popover;
  const maxLeft = Math.max(0, window.innerWidth - offsetWidth);
  const maxTop = Math.max(0, window.innerHeight - offsetHeight);

  popover.style.left = `${Math.min(Math.max(0, left), maxLeft)}px`;
  popover.style.top = `${Math.min(Math.max(0, top + MENU_OFFSET_Y), maxTop)}px`;
};

const selectedMenuItemLabel = computed(() =>
  stockpileStore.menu.item ? jsUcWords(stockpileStore.menu.item) : '',
);

const customAmount = ref<number | null>(null);

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Tab') {
    stockpileStore.closeMenu();
    return;
  }

  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (
      e.target instanceof HTMLInputElement ||
      !(document.activeElement instanceof HTMLButtonElement)
    ) {
      return;
    }
    e.preventDefault();
    handleArrowKeys(e, menuItemEls.value, 'vertical');
  }
};

const handleInputKeydown = (e: KeyboardEvent) => {
  // Escape is left to the popover's native close request
  if (e.key !== 'Escape') {
    e.stopPropagation();
  }
};

const onSelect = (amount: number | 'all' | 'x') => {
  if (amount === 'x') {
    showCustomAmountInput.value = true;
    void nextTick(() => {
      const input = popoverEl.value?.querySelector<HTMLInputElement>('input');
      input?.focus();
    });
    return;
  }

  emit('select', amount);
};

const handleCustomAmountEnter = () => {
  const val = customAmount.value;
  if (typeof val === 'number') {
    emit('select', val);
  }
};

/** Native light dismiss and Escape hide the popover without the store knowing. */
let isClosingFromBrowser = false;

const handleBeforeToggle = (e: Event) => {
  if ((e as ToggleEvent).newState === 'closed') {
    isClosingFromBrowser = true;
    stockpileStore.closeMenu();
    isClosingFromBrowser = false;
  }
};

let openRequestId = 0;

const openPopover = async (popover: HTMLElement): Promise<void> => {
  const requestId = ++openRequestId;
  // A sync watcher runs before the render is queued, so wait for it first
  await Promise.resolve();
  await nextTick();
  if (requestId !== openRequestId) {
    return;
  }
  stockpileStore.anchorTarget?.focus();
  popover.showPopover();
  positionPopover(popover);
  menuItemEls.value?.[0]?.focus();
};

const closePopover = async (popover: HTMLElement): Promise<void> => {
  openRequestId++;
  const anchor = stockpileStore.anchorTarget;
  const neighbour =
    anchor?.nextElementSibling ?? anchor?.previousElementSibling;
  if (!isClosingFromBrowser) {
    popover.hidePopover();
  }
  resetMenu();
  await nextTick();
  if (
    document.activeElement !== null &&
    document.activeElement !== document.body
  ) {
    return;
  }
  if (neighbour instanceof HTMLElement && neighbour.isConnected) {
    neighbour.focus();
    return;
  }
  focusGameSurface();
};

/**
 * Hiding while focus is inside the menu makes the browser restore focus to the
 * element focused when it opened, so the anchor is focused before showing.
 * If the anchor is gone afterwards, focus falls back to a sibling or the canvas.
 * Sync flush so closing runs before the parent re-renders and removes the anchor.
 */
watch(
  () => stockpileStore.menu.isOpen,
  isOpen => {
    const popover = popoverEl.value;
    if (!popover) {
      return;
    }
    void (isOpen ? openPopover(popover) : closePopover(popover));
  },
  { flush: 'sync' },
);

const menuOptions = computed(() => {
  const actionName = stockpileStore.menu.insert ? 'Insert' : 'Withdraw';

  return [
    { label: `${actionName} 1`, value: 1 as const },
    { label: `${actionName} 5`, value: 5 as const },
    { label: `${actionName} x`, value: 'x' as const },
    { label: `${actionName} all`, value: 'all' as const },
  ];
});

const menuCustomLabel = computed(() =>
  stockpileStore.menu.insert ? 'Insert x' : 'Withdraw x',
);

onUnmounted(() => {
  resetMenu();
  stockpileStore.closeMenu();
});
</script>
