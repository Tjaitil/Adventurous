import {
  describe,
  test,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  vi,
} from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { effectScope, ref, type EffectScope } from 'vue';
import { input } from '@/clientScripts/advclientControls';
import { useEscapeToClose } from '@/ui/composables/useEscapeToClose';

describe('useEscapeToClose', () => {
  const isOpen = ref(true);
  const close = vi.fn();
  let scope: EffectScope;
  let menu: HTMLElement;

  beforeAll(() => {
    input.attach();
  });

  beforeEach(() => {
    isOpen.value = true;
    close.mockClear();
    document.body.innerHTML = '<div id="menu" tabindex="-1"></div>';
    menu = document.querySelector('#menu') as HTMLElement;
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
    await fireEvent.keyDown(menu, { key: 'Escape' });

    expect(close).toHaveBeenCalledOnce();
  });

  test.each([{ key: 'Enter' }, { key: 'Escape', repeat: true }])(
    'ignores %o',
    async event => {
      await fireEvent.keyDown(menu, event);

      expect(close).not.toHaveBeenCalled();
    },
  );

  test('does nothing while closed', async () => {
    isOpen.value = false;

    await fireEvent.keyDown(menu, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });

  test('does nothing while the game has the focus', async () => {
    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });

  test('stops listening when its scope is disposed', async () => {
    scope.stop();

    await fireEvent.keyDown(menu, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });

  test.each([
    '<div role="combobox" aria-expanded="true"></div>',
    '<div role="menu"></div>',
    '<div role="dialog"></div>',
  ])('leaves escape to %s', async owner => {
    menu.insertAdjacentHTML('beforeend', owner);

    await fireEvent.keyDown(menu, { key: 'Escape' });

    expect(close).not.toHaveBeenCalled();
  });
});
