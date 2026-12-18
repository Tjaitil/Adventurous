import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Input, type KeyBindings } from '@/engine/Input';

type TestControl = 'JUMP' | 'FIRE' | 'PAUSE' | 'MENU_UP' | 'MENU_DOWN';

const createBindings = (): KeyBindings<TestControl> => ({
  JUMP: { label: 'Jump', binding: 'arrowup', group: 'game' },
  FIRE: { label: 'Fire', binding: 'a', group: 'game' },
  PAUSE: { label: 'Pause', binding: 'p', group: 'game' },
  MENU_UP: { label: 'Menu Up', binding: 'arrowup', group: 'menu' },
  MENU_DOWN: { label: 'Menu Down', binding: 'arrowdown', group: 'menu' },
});

let target: Window;

const send = (type: string, init: KeyboardEventInit) =>
  target.dispatchEvent(new KeyboardEvent(type, init));
const press = (key: string, repeat = false) => send('keydown', { key, repeat });
const release = (key: string) => send('keyup', { key });

describe('Input', () => {
  let input: Input<TestControl>;

  beforeEach(() => {
    target = new EventTarget() as Window;
    input = new Input(createBindings(), {
      requiredControls: ['PAUSE'],
      reservedKeys: ['escape'],
    });
    input.attach(target);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('isHeld is true until the key is released', () => {
    press('A');
    input.clearPressed();
    expect(input.isHeld('FIRE')).toBe(true);

    release('A');
    expect(input.isHeld('FIRE')).toBe(false);
  });

  test('isPressed lasts until cleared and ignores key repeat', () => {
    press('a');
    expect(input.isPressed('FIRE')).toBe(true);

    input.clearPressed();
    press('a', true);

    expect(input.isPressed('FIRE')).toBe(false);
  });

  test('calls every press listener once per press', () => {
    const first = vi.fn<() => void>();
    const second = vi.fn<() => void>();
    input.onPress('PAUSE', first);
    input.onPress('PAUSE', second);

    press('p');
    press('p', true);

    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });

  test('does not run a listener added while dispatching in the same press', () => {
    const late = vi.fn<() => void>();
    input.onPress('PAUSE', () => {
      input.onPress('PAUSE', late);
    });

    press('p');

    expect(late).not.toHaveBeenCalled();
  });

  test('stops calling a listener once it is removed', () => {
    const listener = vi.fn<() => void>();
    const remove = input.onPress('PAUSE', listener);

    remove();
    press('p');

    expect(listener).not.toHaveBeenCalled();
  });

  test('releases held keys when the window loses focus', () => {
    press('a');

    target.dispatchEvent(new Event('blur'));

    expect(input.isHeld('FIRE')).toBe(false);
  });

  test('releases a key whose character changed while held', () => {
    send('keydown', { key: 'a', code: 'KeyA' });

    send('keyup', { key: 'å', code: 'KeyA' });

    expect(input.isHeld('FIRE')).toBe(false);
  });

  test('releases held keys when Cmd is let go', () => {
    send('keydown', { key: 'a', code: 'KeyA' });

    send('keyup', { key: 'Meta', code: 'MetaLeft' });

    expect(input.isHeld('FIRE')).toBe(false);
  });

  test('ignores browser shortcuts', () => {
    send('keydown', { key: 'a', code: 'KeyA', metaKey: true });
    send('keydown', { key: 'p', code: 'KeyP', ctrlKey: true });

    expect(input.isHeld('FIRE')).toBe(false);
    expect(input.isPressed('PAUSE')).toBe(false);
  });

  test('uses the Latin letter of the key on non-Latin layouts', () => {
    send('keydown', { key: 'ф', code: 'KeyA' });

    expect(input.isHeld('FIRE')).toBe(true);
  });

  test('keeps the typed letter on other Latin layouts', () => {
    send('keydown', { key: 'p', code: 'KeyA' });

    expect(input.isHeld('PAUSE')).toBe(true);
    expect(input.isHeld('FIRE')).toBe(false);
  });

  describe('preHandleKeydown', () => {
    test('ignores events it rejects', () => {
      const rejecting = new Input(createBindings(), {
        preHandleKeydown: () => false,
      });
      rejecting.attach(target);

      press('a');

      expect(rejecting.isHeld('FIRE')).toBe(false);
      expect(rejecting.isPressed('FIRE')).toBe(false);
    });

    test('receives the event so it can act on it', () => {
      const preHandleKeydown = vi.fn<(event: KeyboardEvent) => boolean>(
        () => true,
      );
      new Input(createBindings(), { preHandleKeydown }).attach(target);

      press('a');

      expect(preHandleKeydown).toHaveBeenCalledOnce();
    });
  });

  describe('rebinding', () => {
    test('rebinds a control', () => {
      input.setKeyBinding({ JUMP: 'J' });

      press('j');

      expect(input.isHeld('JUMP')).toBe(true);
    });

    test('warns and moves a key already bound in the same group', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      input.setKeyBinding({ PAUSE: 'a' });

      expect(warn).toHaveBeenCalledOnce();
      expect(input.keyBindings.PAUSE.binding).toBe('a');
      expect(input.keyBindings.FIRE.binding).toBeNull();
    });

    test('allows the same key in another group', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      input.setKeyBinding({ FIRE: 'arrowdown' });

      expect(warn).not.toHaveBeenCalled();
      expect(input.keyBindings.MENU_DOWN.binding).toBe('arrowdown');
    });

    test('unbinds a control with null', () => {
      input.setKeyBinding({ FIRE: null });

      press('a');

      expect(input.isPressed('FIRE')).toBe(false);
    });

    test('does not allow binding a reserved key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      input.setKeyBinding({ PAUSE: 'Escape' });

      expect(warn).toHaveBeenCalledOnce();
      expect(input.keyBindings.PAUSE.binding).toBe('p');
    });

    test('does not allow a required control to be left without a key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      input.setKeyBinding({ PAUSE: null });
      input.setKeyBinding({ FIRE: 'p' });

      expect(warn).toHaveBeenCalledTimes(2);
      expect(input.keyBindings.PAUSE.binding).toBe('p');
      expect(input.keyBindings.FIRE.binding).toBe('a');
    });
  });
});
