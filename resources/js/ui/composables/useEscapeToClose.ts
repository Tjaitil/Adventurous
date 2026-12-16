import { useEventListener } from '@vueuse/core';
import { toValue, type MaybeRefOrGetter } from 'vue';

/** Open elements that consume Escape themselves. */
const ESCAPE_OWNERS_SELECTOR =
  '[role=combobox][aria-expanded=true], [role=menu], [role=dialog]';

export const useEscapeToClose = (
  isOpen: MaybeRefOrGetter<boolean>,
  close: () => void,
): void => {
  // Capture phase: check before the owner closes itself and leaves the DOM
  useEventListener(
    window,
    'keydown',
    (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || !toValue(isOpen)) {
        return;
      }
      if (document.querySelector(ESCAPE_OWNERS_SELECTOR) !== null) {
        return;
      }
      close();
    },
    { capture: true },
  );
};
