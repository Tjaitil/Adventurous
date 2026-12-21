import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { KeyBindings, type KeyBindingRecord } from '@/engine/KeyBindings';

type TestControl =
  | 'JUMP'
  | 'FIRE'
  | 'PAUSE'
  | 'MENU_UP'
  | 'MENU_DOWN'
  | 'CLOSE';

const createBindings = (): KeyBindingRecord<TestControl> => ({
  JUMP: { label: 'Jump', binding: 'arrowup', group: 'game' },
  FIRE: { label: 'Fire', binding: 'a', group: 'game' },
  PAUSE: { label: 'Pause', binding: 'p', group: 'game' },
  MENU_UP: { label: 'Menu Up', binding: 'arrowup', group: 'menu' },
  MENU_DOWN: { label: 'Menu Down', binding: 'arrowdown', group: 'menu' },
  CLOSE: { label: 'Close', binding: 'x', group: 'menu', locked: true },
});

const keydown = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('KeyBindings', () => {
  let bindings: KeyBindings<TestControl>;

  beforeEach(() => {
    bindings = new KeyBindings(createBindings(), {
      requiredControls: ['PAUSE'],
      reservedKeys: ['escape'],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('matches', () => {
    test('is true for the control key, including key repeat', () => {
      expect(bindings.matches('FIRE', keydown({ key: 'A' }))).toBe(true);
      expect(
        bindings.matches('FIRE', keydown({ key: 'a', repeat: true })),
      ).toBe(true);
    });

    test('is false for other keys and unbound controls', () => {
      bindings.setKeyBinding({ FIRE: null });

      expect(bindings.matches('JUMP', keydown({ key: 'b' }))).toBe(false);
      expect(bindings.matches('FIRE', keydown({ key: 'a' }))).toBe(false);
    });

    test('follows rebinding', () => {
      bindings.setKeyBinding({ FIRE: 'k' });

      expect(bindings.matches('FIRE', keydown({ key: 'a' }))).toBe(false);
      expect(bindings.matches('FIRE', keydown({ key: 'k' }))).toBe(true);
    });

    test('ignores browser shortcuts', () => {
      expect(
        bindings.matches('FIRE', keydown({ key: 'a', metaKey: true })),
      ).toBe(false);
      expect(
        bindings.matches('FIRE', keydown({ key: 'a', ctrlKey: true })),
      ).toBe(false);
    });

    test('uses the Latin letter of the key on non-Latin layouts', () => {
      expect(
        bindings.matches('FIRE', keydown({ key: 'ф', code: 'KeyA' })),
      ).toBe(true);
    });
  });

  describe('setKeyBinding', () => {
    test('rebinds a control', () => {
      bindings.setKeyBinding({ JUMP: 'J' });

      expect(bindings.keyOf('JUMP')).toBe('j');
    });

    test('warns and moves a key already bound in the same group', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ PAUSE: 'a' });

      expect(warn).toHaveBeenCalledOnce();
      expect(bindings.keyOf('PAUSE')).toBe('a');
      expect(bindings.keyOf('FIRE')).toBeNull();
    });

    test('allows the same key in another group', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ FIRE: 'arrowdown' });

      expect(warn).not.toHaveBeenCalled();
      expect(bindings.keyOf('MENU_DOWN')).toBe('arrowdown');
    });

    test('unbinds a control with null', () => {
      bindings.setKeyBinding({ FIRE: null });

      expect(bindings.keyOf('FIRE')).toBeNull();
    });

    test('does not allow binding a reserved key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ PAUSE: 'Escape' });

      expect(warn).toHaveBeenCalledOnce();
      expect(bindings.keyOf('PAUSE')).toBe('p');
    });

    test('does not allow a required control to be left without a key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ PAUSE: null });
      bindings.setKeyBinding({ FIRE: 'p' });

      expect(warn).toHaveBeenCalledTimes(2);
      expect(bindings.keyOf('PAUSE')).toBe('p');
      expect(bindings.keyOf('FIRE')).toBe('a');
    });

    test('does not allow a locked control to be rebound or unbound', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ CLOSE: 'z' });
      bindings.setKeyBinding({ CLOSE: null });

      expect(warn).toHaveBeenCalledTimes(2);
      expect(bindings.keyOf('CLOSE')).toBe('x');
    });

    test('does not allow another control in the group to take a locked key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      bindings.setKeyBinding({ MENU_UP: 'x' });

      expect(warn).toHaveBeenCalledOnce();
      expect(bindings.keyOf('CLOSE')).toBe('x');
      expect(bindings.keyOf('MENU_UP')).toBe('arrowup');
    });
  });

  test('get exposes the label and group for a rebinding screen', () => {
    expect(bindings.get('CLOSE')).toMatchObject({
      label: 'Close',
      group: 'menu',
      locked: true,
    });
    expect(bindings.groupOf('FIRE')).toBe('game');
  });
});
