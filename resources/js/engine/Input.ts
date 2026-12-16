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
  | 'PLAYER_BLOCK';

/** Lowercased `KeyboardEvent.key` value, `null` when unbound */
export type Binding = string | null;

export type BindingMap = Partial<Record<Control, Binding>>;

/** Escape closes overlays and can not be bound */
const reservedKey = 'escape';

/** Keys which would otherwise scroll the page */
const scrollKeys = new Set([
  ' ',
  'arrowleft',
  'arrowup',
  'arrowright',
  'arrowdown',
]);

/**
 * The character for the pressed key. Letter keys on layouts such as Cyrillic or
 * Greek, or combined with Option, fall back to the Latin letter of the key.
 */
const resolveKey = (event: KeyboardEvent): string => {
  const key = event.key.toLowerCase();
  const letter = /^Key([A-Z])$/.exec(event.code)?.[1];
  const isNonAsciiCharacter = key.length === 1 && key.charCodeAt(0) > 127;

  return letter && isNonAsciiCharacter ? letter.toLowerCase() : key;
};

export class Input {
  public readonly keyBindings: Record<
    Control,
    { label: string; binding: Binding }
  > = {
    PLAYER_MOVE_LEFT: { label: 'Move Left', binding: 'arrowleft' },
    PLAYER_MOVE_UP: { label: 'Move Up', binding: 'arrowup' },
    PLAYER_MOVE_RIGHT: { label: 'Move Right', binding: 'arrowright' },
    PLAYER_MOVE_DOWN: { label: 'Move Down', binding: 'arrowdown' },
    PLAYER_ENTER_BUILDING: { label: 'Enter Building', binding: 'e' },
    PLAYER_START_CONVERSATION: { label: 'Start Conversation', binding: 'w' },
    PLAYER_PAUSE: { label: 'Pause', binding: 'p' },
    PLAYER_TOGGLE_ATTACK_MODE: { label: 'Toggle Attack Mode', binding: 'c' },
    PLAYER_ATTACK: { label: 'Attack', binding: 'a' },
    PLAYER_BLOCK: { label: 'Block', binding: 'q' },
  };

  /** Physical key to the character it had when pressed */
  private readonly heldKeys = new Map<string, string>();
  private readonly pressedKeys = new Set<string>();
  private readonly pressListeners = new Map<Control, () => void>();

  public attach(target: Window = window): void {
    target.addEventListener('keydown', this.handleKeyDown);
    target.addEventListener('keyup', this.handleKeyUp);
    // Keyup is never received for keys let go outside the window
    target.addEventListener('blur', this.reset);
  }

  /** Whether the key is currently down */
  public isHeld(control: Control): boolean {
    const { binding } = this.keyBindings[control];
    return binding !== null && [...this.heldKeys.values()].includes(binding);
  }

  /** Whether the key went down since the last `clearPressed` call */
  public isPressed(control: Control): boolean {
    const { binding } = this.keyBindings[control];
    return binding !== null && this.pressedKeys.has(binding);
  }

  /**
   * For controls which must respond while the game loop is stopped, where
   * polling is not possible.
   */
  public onPress(control: Control, listener: () => void): void {
    this.pressListeners.set(control, listener);
  }

  public clearPressed(): void {
    this.pressedKeys.clear();
  }

  public reset = (): void => {
    this.heldKeys.clear();
    this.pressedKeys.clear();
  };

  /**
   * A key already bound to another control is moved, with a console warning.
   * Pause must always have a key, as nothing else can resume the game.
   *
   * @param bindingMap The new key bindings. Escape is reserved.
   */
  public setKeyBinding(bindingMap: BindingMap): void {
    for (const [control, binding] of Object.entries(bindingMap) as [
      Control,
      Binding,
    ][]) {
      const key = binding?.toLowerCase() ?? null;
      if (key === reservedKey) {
        console.warn(`Key "${key}" is reserved and can not be bound`);
        continue;
      }

      const target = this.keyBindings[control];
      const pause = this.keyBindings.PLAYER_PAUSE;
      const wouldUnbindPause =
        target === pause ? key === null : key === pause.binding;
      if (wouldUnbindPause) {
        console.warn(`"${pause.label}" can not be left without a key`);
        continue;
      }
      for (const other of Object.values(this.keyBindings)) {
        if (key !== null && other !== target && other.binding === key) {
          console.warn(
            `Key "${key}" was bound to "${other.label}", moving it to "${target.label}"`,
          );
          other.binding = null;
        }
      }
      target.binding = key;
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = resolveKey(event);
    // Leave browser shortcuts alone
    if (event.metaKey || (event.ctrlKey && key !== 'control')) return;
    if (scrollKeys.has(key)) {
      event.preventDefault();
    }
    this.heldKeys.set(event.code || key, key);
    if (event.repeat) return;

    this.pressedKeys.add(key);
    for (const [control, listener] of this.pressListeners) {
      if (this.keyBindings[control].binding === key) {
        listener();
      }
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    // macOS sends no keyup for keys released while Cmd is down
    if (event.key === 'Meta') {
      this.reset();
      return;
    }
    this.heldKeys.delete(event.code || resolveKey(event));
  };
}

export const input = new Input();
