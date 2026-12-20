import { toValue, onScopeDispose, type MaybeRefOrGetter } from 'vue';
import { input } from '@/clientScripts/advclientControls';

export const useEscapeToClose = (
  isOpen: MaybeRefOrGetter<boolean>,
  close: () => void,
): void => {
  const removeListener = input.onPress('MENU_CLOSE', () => {
    if (toValue(isOpen)) {
      close();
    }
  });
  onScopeDispose(removeListener);
};
