import { describe, test, expect } from 'vitest';
import { render } from '@testing-library/vue';
import '@testing-library/jest-dom/vitest';
import ScreenLayer from '@/ui/components/HUD/ScreenLayer.vue';

describe('ScreenLayer.vue', () => {
  test.each([
    [true, '-1'],
    [false, null],
  ])('sets tabindex when focusable is %s', (focusable, tabindex) => {
    const { container } = render(ScreenLayer, {
      props: { id: 'game_canvas', focusable },
    });

    expect(container.querySelector('canvas')?.getAttribute('tabindex')).toBe(
      tabindex,
    );
  });
});
