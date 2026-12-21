import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  createKeyBindings,
  keyBindings,
} from '@/clientScripts/advclientKeyBindings';

const keydown = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('advclient key bindings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('does not allow pause to be unbound or escape and tab to be bound', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bindings = createKeyBindings();

    bindings.setKeyBinding({ PLAYER_PAUSE: null });
    bindings.setKeyBinding({ PLAYER_ATTACK: 'Escape' });
    bindings.setKeyBinding({ PLAYER_BLOCK: 'Tab' });

    expect(warn).toHaveBeenCalledTimes(3);
    expect(bindings.keyOf('PLAYER_PAUSE')).toBe('p');
    expect(bindings.keyOf('PLAYER_ATTACK')).toBe('a');
    expect(bindings.keyOf('PLAYER_BLOCK')).toBe('q');
  });

  test('keeps escape as the close key for menus', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const bindings = createKeyBindings();

    bindings.setKeyBinding({ MENU_CLOSE: 'x' });
    bindings.setKeyBinding({ MENU_NAVIGATE_UP: 'Escape' });

    expect(warn).toHaveBeenCalledTimes(2);
    expect(bindings.keyOf('MENU_CLOSE')).toBe('escape');
    expect(bindings.get('MENU_CLOSE').locked).toBe(true);
  });

  test('uses the same key for movement and menu navigation', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(keyBindings.keyOf('PLAYER_MOVE_UP')).toBe('arrowup');
    expect(keyBindings.keyOf('MENU_NAVIGATE_UP')).toBe('arrowup');
    expect(warn).not.toHaveBeenCalled();
  });

  test('does not share bindings between instances', () => {
    createKeyBindings().setKeyBinding({ PLAYER_ATTACK: 'x' });

    expect(createKeyBindings().keyOf('PLAYER_ATTACK')).toBe('a');
  });

  test('lets a list match its navigation key on every repeat', () => {
    const bindings = createKeyBindings();

    expect(
      bindings.matches('MENU_NAVIGATE_DOWN', keydown({ key: 'ArrowDown' })),
    ).toBe(true);
    expect(
      bindings.matches(
        'MENU_NAVIGATE_DOWN',
        keydown({ key: 'ArrowDown', repeat: true }),
      ),
    ).toBe(true);
  });

  test('follows rebinding of a menu control', () => {
    const bindings = createKeyBindings();

    bindings.setKeyBinding({ MENU_NAVIGATE_DOWN: 's' });

    expect(
      bindings.matches('MENU_NAVIGATE_DOWN', keydown({ key: 'ArrowDown' })),
    ).toBe(false);
    expect(bindings.matches('MENU_NAVIGATE_DOWN', keydown({ key: 's' }))).toBe(
      true,
    );
  });
});
