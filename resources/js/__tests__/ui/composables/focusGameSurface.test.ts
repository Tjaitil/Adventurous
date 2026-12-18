import { describe, test, expect, afterEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { focusGameSurface } from '@/ui/composables/focusGameSurface';

describe('focusGameSurface', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('focuses the game surface', () => {
    document.body.innerHTML = '<div data-game-surface tabindex="-1"></div>';

    focusGameSurface();

    expect(document.querySelector('[data-game-surface]')).toHaveFocus();
  });

  test('scrolls to the game surface on focus', () => {
    document.body.innerHTML = '<div data-game-surface tabindex="-1"></div>';
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    focusGameSurface();

    expect(focus).toHaveBeenCalledWith({ preventScroll: false });
    focus.mockRestore();
  });

  test('does nothing without a game surface', () => {
    expect(focusGameSurface).not.toThrow();
  });
});
