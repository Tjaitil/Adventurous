import { beforeEach, describe, expect, test } from 'vitest';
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
    bindings = new KeyBindings<TestControl>(createBindings(), {
      requiredControls: ['PAUSE'],
      reservedKeys: ['escape'],
    });
  });

  describe('matches', () => {
    test('is true for the control key, including key repeat', () => {
      expect(bindings.matches('FIRE', keydown({ key: 'A' }))).toBe(true);
      expect(
        bindings.matches('FIRE', keydown({ key: 'a', repeat: true })),
      ).toBe(true);
    });

    test('is false for other keys and unbound controls', () => {
      bindings.setKeyBinding(['FIRE', null]);

      expect(bindings.matches('JUMP', keydown({ key: 'b' }))).toBe(false);
      expect(bindings.matches('FIRE', keydown({ key: 'a' }))).toBe(false);
    });

    test('follows rebinding', () => {
      bindings.setKeyBinding(['FIRE', 'k']);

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
      bindings.setKeyBinding(['JUMP', 'J']);

      expect(bindings.keyOf('JUMP')).toBe('j');
    });

    test('refuses a key already bound in the same group', () => {
      expect(() => bindings.setKeyBinding(['PAUSE', 'a'])).toThrow(
        'already bound to "Fire"',
      );
      expect(bindings.keyOf('PAUSE')).toBe('p');
      expect(bindings.keyOf('FIRE')).toBe('a');
    });

    test('allows binding a key once its owner has been unbound', () => {
      bindings.setKeyBinding(['FIRE', null], ['PAUSE', 'a']);

      expect(bindings.keyOf('PAUSE')).toBe('a');
      expect(bindings.keyOf('FIRE')).toBeNull();
    });

    test('allows rebinding a control to its own key', () => {
      bindings.setKeyBinding(['FIRE', 'A']);

      expect(bindings.keyOf('FIRE')).toBe('a');
    });

    test('allows the same key in another group', () => {
      bindings.setKeyBinding(['FIRE', 'arrowdown']);

      expect(bindings.keyOf('MENU_DOWN')).toBe('arrowdown');
    });

    test('unbinds a control with null', () => {
      bindings.setKeyBinding(['FIRE', null]);

      expect(bindings.keyOf('FIRE')).toBeNull();
    });

    test('does not allow binding a reserved key', () => {
      expect(() => bindings.setKeyBinding(['PAUSE', 'Escape'])).toThrow(
        'reserved',
      );
      expect(bindings.keyOf('PAUSE')).toBe('p');
    });

    test('does not allow a required control to be unbound', () => {
      expect(() => bindings.setKeyBinding(['PAUSE', null])).toThrow(
        'without a key',
      );
      expect(bindings.keyOf('PAUSE')).toBe('p');
    });

    test('does not allow a locked control to be rebound or unbound', () => {
      expect(() => bindings.setKeyBinding(['CLOSE', 'z'])).toThrow(
        'can not be rebound',
      );
      expect(() => bindings.setKeyBinding(['CLOSE', null])).toThrow(
        'can not be rebound',
      );
      expect(bindings.keyOf('CLOSE')).toBe('x');
    });

    test('refuses the key of a locked control in the same group', () => {
      expect(() => bindings.setKeyBinding(['MENU_UP', 'x'])).toThrow(
        'already bound to "Close"',
      );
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
