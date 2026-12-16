import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Input } from '@/engine/Input';

const press = (key: string, repeat = false) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat }));
const release = (key: string) =>
  window.dispatchEvent(new KeyboardEvent('keyup', { key }));

describe('Input', () => {
  let input: Input;

  beforeEach(() => {
    input = new Input();
    input.attach();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('isHeld is true until the key is released', () => {
    press('ArrowLeft');
    input.clearPressed();
    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(true);

    release('ArrowLeft');
    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(false);
  });

  test('isPressed lasts one frame and ignores key repeat', () => {
    press('E');
    expect(input.isPressed('PLAYER_ENTER_BUILDING')).toBe(true);

    input.clearPressed();
    press('e', true);

    expect(input.isPressed('PLAYER_ENTER_BUILDING')).toBe(false);
  });

  test('calls the press listener without a game loop', () => {
    const listener = vi.fn<() => void>();
    input.onPress('PLAYER_PAUSE', listener);

    press('p');
    press('p', true);

    expect(listener).toHaveBeenCalledOnce();
  });

  test('releases held keys when the window loses focus', () => {
    press('a');

    window.dispatchEvent(new Event('blur'));

    expect(input.isHeld('PLAYER_ATTACK')).toBe(false);
  });

  test('rebinds a control, including movement', () => {
    input.setKeyBinding({ PLAYER_MOVE_LEFT: 'J' });

    press('j');

    expect(input.isHeld('PLAYER_MOVE_LEFT')).toBe(true);
  });

  test('warns and moves a key already bound to another control', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    input.setKeyBinding({ PLAYER_PAUSE: 'w' });

    expect(warn).toHaveBeenCalledOnce();
    expect(input.keyBindings.PLAYER_PAUSE.binding).toBe('w');
    expect(input.keyBindings.PLAYER_START_CONVERSATION.binding).toBeNull();
  });

  test('unbinds a control with null', () => {
    input.setKeyBinding({ PLAYER_ATTACK: null });

    press('a');

    expect(input.isPressed('PLAYER_ATTACK')).toBe(false);
  });

  test('does not allow binding escape', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    input.setKeyBinding({ PLAYER_PAUSE: 'Escape' });

    expect(warn).toHaveBeenCalledOnce();
    expect(input.keyBindings.PLAYER_PAUSE.binding).toBe('p');
  });

  const send = (type: string, init: KeyboardEventInit) =>
    window.dispatchEvent(new KeyboardEvent(type, init));

  test('releases a key whose character changed while held', () => {
    send('keydown', { key: 'a', code: 'KeyA' });

    send('keyup', { key: 'å', code: 'KeyA' });

    expect(input.isHeld('PLAYER_ATTACK')).toBe(false);
  });

  test('releases held keys when Cmd is let go', () => {
    send('keydown', { key: 'a', code: 'KeyA' });

    send('keyup', { key: 'Meta', code: 'MetaLeft' });

    expect(input.isHeld('PLAYER_ATTACK')).toBe(false);
  });

  test('ignores browser shortcuts', () => {
    send('keydown', { key: 'a', code: 'KeyA', metaKey: true });
    send('keydown', { key: 'c', code: 'KeyC', ctrlKey: true });

    expect(input.isHeld('PLAYER_ATTACK')).toBe(false);
    expect(input.isPressed('PLAYER_TOGGLE_ATTACK_MODE')).toBe(false);
  });

  test('uses the Latin letter of the key on non-Latin layouts', () => {
    send('keydown', { key: 'ф', code: 'KeyA' });

    expect(input.isHeld('PLAYER_ATTACK')).toBe(true);
  });

  test('keeps the typed letter on other Latin layouts', () => {
    send('keydown', { key: 'q', code: 'KeyA' });

    expect(input.isHeld('PLAYER_BLOCK')).toBe(true);
    expect(input.isHeld('PLAYER_ATTACK')).toBe(false);
  });

  test('does not allow pause to be left without a key', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    input.setKeyBinding({ PLAYER_PAUSE: null });
    input.setKeyBinding({ PLAYER_ATTACK: 'p' });

    expect(warn).toHaveBeenCalledTimes(2);
    expect(input.keyBindings.PLAYER_PAUSE.binding).toBe('p');
    expect(input.keyBindings.PLAYER_ATTACK.binding).toBe('a');
  });
});
