import { describe, test, expect, afterEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { defineComponent, h, nextTick, ref, useTemplateRef } from 'vue';
import { render, screen } from '@testing-library/vue';
import { useFocusOnOpen } from '@/ui/composables/useFocusOnOpen';

const isOpen = ref(false);

const Menu = defineComponent({
  setup() {
    const root = useTemplateRef<HTMLElement>('root');
    useFocusOnOpen(root, isOpen);
    return () =>
      h('div', [
        h('div', { 'data-game-surface': '', tabindex: -1 }, 'surface'),
        h('div', { ref: 'root', tabindex: -1, 'data-testid': 'menu' }, 'menu'),
      ]);
  },
});

describe('useFocusOnOpen', () => {
  afterEach(() => {
    isOpen.value = false;
  });

  test('does not move focus while closed', async () => {
    render(Menu);
    await nextTick();

    expect(screen.getByTestId('menu')).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  test('focuses the root on open', async () => {
    render(Menu);

    isOpen.value = true;
    await nextTick();
    await nextTick();

    expect(screen.getByTestId('menu')).toHaveFocus();
  });

  test('returns focus to the game surface on close', async () => {
    const { container } = render(Menu);
    isOpen.value = true;
    await nextTick();
    await nextTick();

    isOpen.value = false;
    await nextTick();

    expect(screen.getByTestId('menu')).not.toHaveFocus();
    expect(container.querySelector('[data-game-surface]')).toHaveFocus();
  });
});
