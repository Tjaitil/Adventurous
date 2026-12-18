import { nextTick, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { focusGameSurface } from './focusGameSurface';

/**
 * Focuses `root` once `isOpen` turns true and returns focus to the game
 * surface when it turns false. `root` must be focusable (`tabindex="-1"`).
 */
export const useFocusOnOpen = (
  root: MaybeRefOrGetter<HTMLElement | null | undefined>,
  isOpen: MaybeRefOrGetter<boolean>,
): void => {
  watch(
    () => toValue(isOpen),
    async open => {
      if (!open) {
        focusGameSurface();
        return;
      }
      await nextTick();
      toValue(root)?.focus();
    },
  );
};
