import { KeyBindings, isBrowserShortcut, resolveKey } from './KeyBindings';

/** Receives the keydown event which caused the press */
export type PressListener = (event: KeyboardEvent) => void;

export interface InputOptions {
  /** Called for each keydown. Return `false` to ignore the event entirely */
  preHandleKeydown?: (event: KeyboardEvent) => boolean;
}

/**
 * Tracks which keys are held or pressed, and calls press listeners, for the
 * controls of a `KeyBindings`. Use `KeyBindings.matches` for a component which
 * handles key events itself.
 */
export class Input<TControl extends string> {
  public readonly keyBindings: KeyBindings<TControl>;
  private readonly preHandleKeydown: (event: KeyboardEvent) => boolean;

  /** Physical key to the character it had when pressed */
  private readonly heldKeys = new Map<string, string>();
  private readonly pressedKeys = new Set<string>();
  private readonly pressListeners = new Map<TControl, Set<PressListener>>();

  public constructor(
    keyBindings: KeyBindings<TControl>,
    options: InputOptions = {},
  ) {
    this.keyBindings = keyBindings;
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
    const binding = this.keyBindings.keyOf(control);
    return binding !== null && [...this.heldKeys.values()].includes(binding);
  }

  /** Whether the key went down since the last `clearPressed` call */
  public isPressed(control: TControl): boolean {
    const binding = this.keyBindings.keyOf(control);
    return binding !== null && this.pressedKeys.has(binding);
  }

  /**
   * For controls which must respond while the game loop is stopped, where
   * polling is not possible. Fires once per press, from anywhere in the
   * window; use `KeyBindings.matches` to handle a key on one element, or to
   * repeat.
   *
   * @returns A function which removes the listener
   */
  public onPress(control: TControl, listener: PressListener): () => void {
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

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = resolveKey(event);
    if (isBrowserShortcut(event, key)) return;
    if (!this.preHandleKeydown(event)) return;

    this.heldKeys.set(event.code || key, key);
    if (event.repeat) return;

    this.pressedKeys.add(key);
    for (const [control, listeners] of this.pressListeners) {
      if (this.keyBindings.keyOf(control) === key) {
        [...listeners].forEach(listener => listener(event));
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
