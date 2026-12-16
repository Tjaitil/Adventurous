import { describe, test, expect, afterEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { focusGameCanvas } from '@/ui/composables/focusGameCanvas';

describe('focusGameCanvas', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('focuses the game canvas', () => {
    document.body.innerHTML =
      '<canvas id="game_canvas" tabindex="-1"></canvas>';

    focusGameCanvas();

    expect(document.getElementById('game_canvas')).toHaveFocus();
  });

  test('scrolls to the game canvas on focus', () => {
    document.body.innerHTML = '<canvas id="game_canvas"></canvas>';
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    focusGameCanvas();

    expect(focus).toHaveBeenCalledWith({ preventScroll: false });
    focus.mockRestore();
  });

  test('does nothing without a game canvas', () => {
    expect(focusGameCanvas).not.toThrow();
  });
});
