import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Input } from '@/engine/Input';
import { KeyBindings, type KeyBindingRecord } from '@/engine/KeyBindings';

type TestControl = 'JUMP' | 'FIRE' | 'PAUSE' | 'MENU_UP' | 'MENU_DOWN';

const createBindings = (): KeyBindingRecord<TestControl> => ({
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
    input = new Input(new KeyBindings(createBindings()));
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
      const rejecting = new Input(new KeyBindings(createBindings()), {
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
      new Input(new KeyBindings(createBindings()), {
        preHandleKeydown,
      }).attach(target);

      press('a');

      expect(preHandleKeydown).toHaveBeenCalledOnce();
    });
  });
});

describe('Input.onPress event', () => {
  test('passes the keydown event to the listener', () => {
    const target = new EventTarget() as Window;
    const input = new Input(new KeyBindings(createBindings()));
    input.attach(target);
    const listener = vi.fn<(event: KeyboardEvent) => void>();
    input.onPress('FIRE', listener);

    const event = new KeyboardEvent('keydown', { key: 'a' });
    target.dispatchEvent(event);

    expect(listener).toHaveBeenCalledExactlyOnceWith(event);
  });
});
