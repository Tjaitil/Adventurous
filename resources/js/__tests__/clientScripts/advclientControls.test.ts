import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createInput, type GameInput } from '@/clientScripts/advclientControls';

describe('AdvclientControls focus routing', () => {
  let input: GameInput;
  let surface: HTMLElement;
  let menu: HTMLElement;

  const pressOn = (element: Element, key: string) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    element.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    document.body.innerHTML = `
      <div data-game-surface><canvas id="canvas"></canvas></div>
      <div id="menu" tabindex="-1"></div>`;
    surface = document.querySelector('#canvas') as HTMLElement;
    menu = document.querySelector('#menu') as HTMLElement;
    input = createInput();
    input.attach(window);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  test('the game owns keys pressed on the page and the game surface', () => {
    pressOn(document.body, 'ArrowLeft');
    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(true);

    pressOn(surface, 'ArrowUp');
    expect(input.isHeld('PLAYER_MOVE_UP')).toBe(true);
  });

  test('a menu owns keys pressed outside the game surface', () => {
    pressOn(menu, 'ArrowUp');

    expect(input.isHeld('PLAYER_MOVE_UP')).toBe(false);
    expect(input.isHeld('MENU_NAVIGATE_UP')).toBe(true);
  });

  test('keeps the scroll keys for the menu', () => {
    expect(pressOn(surface, 'ArrowDown').defaultPrevented).toBe(true);
    expect(pressOn(menu, 'ArrowDown').defaultPrevented).toBe(false);
  });

  test('ignores press listeners outside their scope', () => {
    const pause = vi.fn<() => void>();
    input.onPress('PLAYER_PAUSE', pause);

    pressOn(menu, 'p');
    expect(pause).not.toHaveBeenCalled();

    pressOn(surface, 'p');
    expect(pause).toHaveBeenCalledOnce();
  });

  test('uses the same key for different scopes', () => {
    pressOn(menu, 'ArrowUp');
    expect(input.isHeld('MENU_NAVIGATE_UP')).toBe(true);
    expect(input.isHeld('PLAYER_MOVE_UP')).toBe(false);
  });

  test('does not block scrolling for browser shortcuts', () => {
    const shortcut = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      metaKey: true,
      cancelable: true,
      bubbles: true,
    });

    surface.dispatchEvent(shortcut);

    expect(shortcut.defaultPrevented).toBe(false);
  });

  test('can be passed as a callback without losing its instance', () => {
    pressOn(surface, 'ArrowLeft');
    const { reset } = input;

    reset();

    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(false);
  });

  test('releases held keys when focus moves to a menu', () => {
    pressOn(surface, 'ArrowLeft');

    menu.focus();

    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(false);
  });
});

describe('AdvclientControls map key', () => {
  test('opens the map with M on the game surface only', () => {
    document.body.innerHTML =
      '<div data-game-surface><canvas id="c"></canvas></div><div id="m" tabindex="-1"></div>';
    const input = createInput();
    input.attach(window);
    const press = (selector: string) =>
      document
        .querySelector(selector)
        ?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'm', bubbles: true }),
        );

    press('#m');
    expect(input.isPressed('PLAYER_OPEN_MAP')).toBe(false);

    press('#c');
    expect(input.isPressed('PLAYER_OPEN_MAP')).toBe(true);
    document.body.innerHTML = '';
  });
});

describe('AdvclientControls onPress event', () => {
  test('lets a listener cancel the key it was called for', () => {
    document.body.innerHTML = '<ul id="list" tabindex="-1"></ul>';
    const input = createInput();
    input.attach(window);
    input.onPress('MENU_NAVIGATE_DOWN', event => {
      event.preventDefault();
    });

    const event = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    document.querySelector('#list')?.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    document.body.innerHTML = '';
  });
});
