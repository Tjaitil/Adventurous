/** Lowercased `KeyboardEvent.key` value, `null` when unbound */
export type Binding = string | null;

export type KeyBinding = {
  label: string;
  binding: Binding;
  /** A key can only be bound to one control within a group */
  group?: string;
};

export type KeyBindings<TControl extends string> = Record<TControl, KeyBinding>;

export type BindingMap<TControl extends string> = Partial<
  Record<TControl, Binding>
>;

export interface InputOptions<TControl extends string> {
  /** Controls which can never be left without a key */
  requiredControls?: TControl[];
  /** Keys which can not be bound to any control */
  reservedKeys?: string[];
  /** Called for each keydown. Return `false` to ignore the event entirely */
  preHandleKeydown?: (event: KeyboardEvent) => boolean;
}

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

export class Input<TControl extends string> {
  public readonly keyBindings: KeyBindings<TControl>;
  private readonly requiredControls: TControl[];
  private readonly reservedKeys: string[];
  private readonly preHandleKeydown: (event: KeyboardEvent) => boolean;

  /** Physical key to the character it had when pressed */
  private readonly heldKeys = new Map<string, string>();
  private readonly pressedKeys = new Set<string>();
  private readonly pressListeners = new Map<TControl, Set<() => void>>();

  public constructor(
    keyBindings: KeyBindings<TControl>,
    options: InputOptions<TControl> = {},
  ) {
    this.keyBindings = keyBindings;
    this.requiredControls = options.requiredControls ?? [];
    this.reservedKeys = options.reservedKeys ?? [];
    this.preHandleKeydown = options.preHandleKeydown ?? (() => true);
  }

  /**
   * @param capture Receive keydown before the elements below the target, so
   * `preHandleKeydown` sees the page as it was when the key was pressed
   */
  public attach(target: Window = window, capture = false): void {
    target.addEventListener('keydown', this.handleKeyDown, capture);
    target.addEventListener('keyup', this.handleKeyUp);
    // Keyup is never received for keys let go outside the window
    target.addEventListener('blur', this.reset);
  }

  /** Whether the key is currently down */
  public isHeld(control: TControl): boolean {
    const { binding } = this.keyBindings[control];
    return binding !== null && [...this.heldKeys.values()].includes(binding);
  }

  /** Whether the key went down since the last `clearPressed` call */
  public isPressed(control: TControl): boolean {
    const { binding } = this.keyBindings[control];
    return binding !== null && this.pressedKeys.has(binding);
  }

  /**
   * For controls which must respond while the game loop is stopped, where
   * polling is not possible.
   *
   * @returns A function which removes the listener
   */
  public onPress(control: TControl, listener: () => void): () => void {
    const listeners = this.pressListeners.get(control) ?? new Set();
    listeners.add(listener);
    this.pressListeners.set(control, listeners);

    return () => {
      listeners.delete(listener);
    };
  }

  public clearPressed(): void {
    this.pressedKeys.clear();
  }

  public reset = (): void => {
    this.heldKeys.clear();
    this.pressedKeys.clear();
  };

  /**
   * A key already bound to another control in the same group is moved, with a
   * console warning. Required controls can not lose their key this way.
   */
  public setKeyBinding(bindingMap: BindingMap<TControl>): void {
    for (const [control, binding] of Object.entries(bindingMap) as [
      TControl,
      Binding,
    ][]) {
      const key = binding?.toLowerCase() ?? null;
      if (key !== null && this.reservedKeys.includes(key)) {
        console.warn(`Key "${key}" is reserved and can not be bound`);
        continue;
      }

      const target = this.keyBindings[control];
      const unbound = this.requiredControls.find(required =>
        required === control
          ? key === null
          : key === this.keyBindings[required].binding &&
            target.group === this.keyBindings[required].group,
      );
      if (unbound) {
        console.warn(
          `"${this.keyBindings[unbound].label}" can not be left without a key`,
        );
        continue;
      }
      for (const other of Object.values<KeyBinding>(this.keyBindings)) {
        if (other.group !== target.group) continue;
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
    if (!this.preHandleKeydown(event)) return;

    this.heldKeys.set(event.code || key, key);
    if (event.repeat) return;

    this.pressedKeys.add(key);
    for (const [control, listeners] of this.pressListeners) {
      if (this.keyBindings[control].binding === key) {
        [...listeners].forEach(listener => listener());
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
