import { Input, type KeyBindings } from '@/engine/Input';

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
  | 'MENU_NAVIGATE_RIGHT';

/** `client` is the game world, `menu` is an open overlay */
export type Scope = 'client' | 'menu';

type ControlBindings = KeyBindings<Control> & Record<Control, { group: Scope }>;

/** Open elements that consume Escape themselves */
const ESCAPE_OWNERS_SELECTOR =
  '[role=combobox][aria-expanded=true], [role=menu], [role=dialog]';

/** The game owns the keys while focus is on the page or the game surface */
const scopeOfTarget = (target: EventTarget | null): Scope =>
  target === document.body ||
  (target instanceof Element && target.closest('[data-game-surface]') !== null)
    ? 'client'
    : 'menu';

/** Keys which would otherwise scroll the page */
const scrollKeys = new Set([
  ' ',
  'arrowleft',
  'arrowup',
  'arrowright',
  'arrowdown',
]);

const createBindings = (): ControlBindings => ({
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
  MENU_CLOSE: { label: 'Close', binding: 'escape', group: 'menu' },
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
});

/**
 * The controls of the game. Controls belong to a scope, and only respond while
 * their scope is the active one: arrow keys move the player in `client` and
 * navigate in `menu`. The scope follows where focus is: on the game surface the
 * game owns the keys, anywhere else a menu does.
 */
export class AdvclientControls {
  private scope: Scope = 'client';
  private readonly bindings = createBindings();
  private readonly input = new Input<Control>(this.bindings, {
    // Nothing else can resume a paused game
    requiredControls: ['PLAYER_PAUSE'],
    // Escape closes overlays
    reservedKeys: ['escape'],
    preHandleKeydown: event => this.preHandleKeydown(event),
  });

  public get keyBindings(): ControlBindings {
    return this.bindings;
  }

  public attach(target: Window = window): void {
    // Capture, so open elements which consume Escape are seen before they close
    this.input.attach(target, true);
    // Keys held on one side must not carry over to the other
    target.addEventListener('focusin', event =>
      this.setScope(scopeOfTarget(event.target)),
    );
  }

  public isHeld(control: Control): boolean {
    return this.isActive(control) && this.input.isHeld(control);
  }

  public isPressed(control: Control): boolean {
    return this.isActive(control) && this.input.isPressed(control);
  }

  public onPress(control: Control, listener: () => void): () => void {
    return this.input.onPress(control, () => {
      if (this.isActive(control)) {
        listener();
      }
    });
  }

  public clearPressed(): void {
    this.input.clearPressed();
  }

  public readonly reset = (): void => {
    this.input.reset();
  };

  public setKeyBinding(
    ...parameters: Parameters<Input<Control>['setKeyBinding']>
  ): void {
    this.input.setKeyBinding(...parameters);
  }

  private isActive(control: Control): boolean {
    return this.bindings[control].group === this.scope;
  }

  private setScope(scope: Scope): void {
    if (scope === this.scope) return;
    this.scope = scope;
    this.input.reset();
  }

  private preHandleKeydown(event: KeyboardEvent): boolean {
    this.setScope(scopeOfTarget(event.target));

    if (
      event.key === 'Escape' &&
      document.querySelector(ESCAPE_OWNERS_SELECTOR) !== null
    ) {
      return false;
    }
    // Menus use these keys to scroll and navigate
    if (this.scope === 'client' && scrollKeys.has(event.key.toLowerCase())) {
      event.preventDefault();
    }
    return true;
  }
}

export type GameInput = AdvclientControls;

export const createInput = (): GameInput => new AdvclientControls();

export const input = createInput();
