import { describe, test, expect, afterEach } from 'vitest';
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

  test('does nothing without a game canvas', () => {
    expect(focusGameCanvas).not.toThrow();
  });
});
