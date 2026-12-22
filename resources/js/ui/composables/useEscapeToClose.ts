import { useEventListener } from '@vueuse/core';
import { toValue, type MaybeRefOrGetter } from 'vue';
import { keyBindings } from '@/clientScripts/advclientKeyBindings';

/** Open elements that consume Escape themselves. */
const ESCAPE_OWNERS_SELECTOR =
  '[role=combobox][aria-expanded=true], [role=menu], [role=dialog], [data-owns-escape]';

export const useEscapeToClose = (
  isOpen: MaybeRefOrGetter<boolean>,
  close: () => void,
): void => {
  // Capture phase: check before the owner closes itself and leaves the DOM
  useEventListener(
    window,
    'keydown',
    (event: KeyboardEvent) => {
      if (
        event.repeat ||
        !toValue(isOpen) ||
        !keyBindings.matches('MENU_CLOSE', event)
      ) {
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
