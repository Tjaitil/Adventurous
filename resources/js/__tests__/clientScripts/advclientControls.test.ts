import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createInput, type GameInput } from '@/clientScripts/advclientControls';

let target: Window;

const press = (key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));

describe('AdvclientControls', () => {
  let input: GameInput;

  beforeEach(() => {
    input = createInput();
    target = new EventTarget() as Window;
    input.attach(target);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('uses the same key for different scopes', () => {
    press('ArrowUp');
    expect(input.isHeld('PLAYER_MOVE_UP')).toBe(true);
    expect(input.isHeld('MENU_NAVIGATE_UP')).toBe(false);

    input.setScope('menu');
    expect(input.isHeld('PLAYER_MOVE_UP')).toBe(false);
    expect(input.isHeld('MENU_NAVIGATE_UP')).toBe(true);
  });

  test('ignores press listeners outside their scope', () => {
    const listener = vi.fn<() => void>();
    input.onPress('PLAYER_PAUSE', listener);
    input.setScope('menu');

    press('p');

    expect(listener).not.toHaveBeenCalled();
  });

  test('drops presses but keeps held keys when the scope changes', () => {
    input.setScope('menu');
    press('ArrowLeft');

    input.setScope('client');

    expect(input.isPressed('PLAYER_MOVE_LEFT')).toBe(false);
    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(true);
  });

  test('ignores menu press listeners outside the menu scope', () => {
    const listener = vi.fn<() => void>();
    input.onPress('MENU_NAVIGATE_DOWN', listener);

    press('ArrowDown');
    expect(listener).not.toHaveBeenCalled();

    input.setScope('menu');
    press('ArrowDown');
    expect(listener).toHaveBeenCalledOnce();
  });

  test('does not block scrolling for browser shortcuts', () => {
    const shortcut = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      metaKey: true,
      cancelable: true,
    });

    target.dispatchEvent(shortcut);

    expect(shortcut.defaultPrevented).toBe(false);
  });

  test('can be passed as a callback without losing its instance', () => {
    press('ArrowLeft');
    const { reset } = input;

    reset();

    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(false);
  });

  test('only blocks scrolling in the client scope', () => {
    const arrowDown = () =>
      new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
    const inClient = arrowDown();
    target.dispatchEvent(inClient);

    input.setScope('menu');
    const inMenu = arrowDown();
    target.dispatchEvent(inMenu);

    expect(inClient.defaultPrevented).toBe(true);
    expect(inMenu.defaultPrevented).toBe(false);
  });

  test('does not allow pause to be unbound or escape to be bound', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    input.setKeyBinding({ PLAYER_PAUSE: null });
    input.setKeyBinding({ PLAYER_ATTACK: 'Escape' });

    expect(warn).toHaveBeenCalledTimes(2);
    expect(input.keyBindings.PLAYER_PAUSE.binding).toBe('p');
    expect(input.keyBindings.PLAYER_ATTACK.binding).toBe('a');
  });

  test('does not share bindings between instances', () => {
    input.setKeyBinding({ PLAYER_ATTACK: 'x' });

    expect(createInput().keyBindings.PLAYER_ATTACK.binding).toBe('a');
  });
});
