import {
  KeyBindings,
  type KeyBinding,
  type KeyBindingRecord,
} from '@/engine/KeyBindings';

export type Control =
  | 'PLAYER_MOVE_LEFT'
  | 'PLAYER_MOVE_UP'
  | 'PLAYER_MOVE_RIGHT'
  | 'PLAYER_MOVE_DOWN'
  | 'PLAYER_ENTER_BUILDING'
  | 'PLAYER_START_CONVERSATION'
  | 'PLAYER_PAUSE'
  | 'PLAYER_TOGGLE_ATTACK_MODE'
  | 'PLAYER_ATTACK'
  | 'PLAYER_BLOCK'
  | 'PLAYER_OPEN_MAP'
  | 'MENU_CLOSE'
  | 'MENU_NAVIGATE_UP'
  | 'MENU_NAVIGATE_DOWN'
  | 'MENU_NAVIGATE_LEFT'
  | 'MENU_NAVIGATE_RIGHT'
  | 'MAP_SCROLL_UP'
  | 'MAP_SCROLL_DOWN'
  | 'MAP_SCROLL_LEFT'
  | 'MAP_SCROLL_RIGHT'
  | 'MAP_ZOOM_IN'
  | 'MAP_ZOOM_OUT';

/**
 * `client` is the game world, `menu` is an open overlay, `map` is the map. The
 * game loop never enters `map`, its controls only work with `matches`.
 */
export type Scope = 'client' | 'menu' | 'map';

type ControlBinding = KeyBinding & { group: Scope };

const createBindings = (): KeyBindingRecord<Control> &
  Record<Control, ControlBinding> => ({
  PLAYER_MOVE_LEFT: {
    label: 'Move Left',
    binding: 'arrowleft',
    group: 'client',
  },
  PLAYER_MOVE_UP: { label: 'Move Up', binding: 'arrowup', group: 'client' },
  PLAYER_MOVE_RIGHT: {
    label: 'Move Right',
    binding: 'arrowright',
    group: 'client',
  },
  PLAYER_MOVE_DOWN: {
    label: 'Move Down',
    binding: 'arrowdown',
    group: 'client',
  },
  PLAYER_ENTER_BUILDING: {
    label: 'Enter Building',
    binding: 'e',
    group: 'client',
  },
  PLAYER_START_CONVERSATION: {
    label: 'Start Conversation',
    binding: 'w',
    group: 'client',
  },
  PLAYER_PAUSE: { label: 'Pause', binding: 'p', group: 'client' },
  PLAYER_TOGGLE_ATTACK_MODE: {
    label: 'Toggle Attack Mode',
    binding: 'c',
    group: 'client',
  },
  PLAYER_ATTACK: { label: 'Attack', binding: 'a', group: 'client' },
  PLAYER_BLOCK: { label: 'Block', binding: 'q', group: 'client' },
  PLAYER_OPEN_MAP: { label: 'Open Map', binding: 'm', group: 'client' },
  MENU_CLOSE: {
    label: 'Close',
    binding: 'escape',
    group: 'menu',
    locked: true,
  },
  MENU_NAVIGATE_UP: {
    label: 'Navigate Up',
    binding: 'arrowup',
    group: 'menu',
  },
  MENU_NAVIGATE_DOWN: {
    label: 'Navigate Down',
    binding: 'arrowdown',
    group: 'menu',
  },
  MENU_NAVIGATE_LEFT: {
    label: 'Navigate Left',
    binding: 'arrowleft',
    group: 'menu',
  },
  MENU_NAVIGATE_RIGHT: {
    label: 'Navigate Right',
    binding: 'arrowright',
    group: 'menu',
  },
  MAP_SCROLL_UP: { label: 'Scroll Map Up', binding: 'arrowup', group: 'map' },
  MAP_SCROLL_DOWN: {
    label: 'Scroll Map Down',
    binding: 'arrowdown',
    group: 'map',
  },
  MAP_SCROLL_LEFT: {
    label: 'Scroll Map Left',
    binding: 'arrowleft',
    group: 'map',
  },
  MAP_SCROLL_RIGHT: {
    label: 'Scroll Map Right',
    binding: 'arrowright',
    group: 'map',
  },
  MAP_ZOOM_IN: { label: 'Zoom Map In', binding: '+', group: 'map' },
  MAP_ZOOM_OUT: { label: 'Zoom Map Out', binding: '-', group: 'map' },
});

export const createKeyBindings = (): KeyBindings<Control> =>
  new KeyBindings<Control>(createBindings(), {
    // Nothing else can resume a paused game
    requiredControls: ['PLAYER_PAUSE'],
    // Escape closes menus and Tab moves focus
    reservedKeys: ['escape', 'tab'],
  });

/** The keys of the game, for the game loop and for menus alike */
export const keyBindings = createKeyBindings();
