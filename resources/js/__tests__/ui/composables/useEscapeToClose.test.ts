import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { effectScope, ref, type EffectScope } from 'vue';
import { useEscapeToClose } from '@/ui/composables/useEscapeToClose';

describe('useEscapeToClose', () => {
  const isOpen = ref(true);
  const close = vi.fn();
  let scope: EffectScope;

  beforeEach(() => {
    isOpen.value = true;
    close.mockClear();
    scope = effectScope();
    scope.run(() => {
      useEscapeToClose(isOpen, close);
    });
  });

  afterEach(() => {
    scope.stop();
    document.body.innerHTML = '';
  });

  test('closes on escape', async () => {
    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(close).toHaveBeenCalledOnce();
  });

  test.each([{ key: 'Enter' }, { key: 'Escape', repeat: true }])(
    'ignores %o',
    async event => {
      await fireEvent.keyDown(document.body, event);

      expect(close).not.toHaveBeenCalled();
    },
  );

  test('does nothing while closed', async () => {
    isOpen.value = false;

    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });

  test.each([
    '<div role="combobox" aria-expanded="true"></div>',
    '<div role="menu"></div>',
    '<div role="dialog"></div>',
  ])('leaves escape to %s', async owner => {
    document.body.innerHTML = owner;

    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });
});
