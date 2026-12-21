/** Lowercased `KeyboardEvent.key` value, `null` when unbound */
export type Binding = string | null;

export type KeyBinding = {
  label: string;
  binding: Binding;
  /** A key can only be bound to one control within a group */
  group?: string;
  /** Shown with the other controls, but can not be rebound */
  locked?: boolean;
};

export type KeyBindingRecord<TControl extends string> = Record<
  TControl,
  KeyBinding
>;

export type BindingMap<TControl extends string> = Partial<
  Record<TControl, Binding>
>;

export interface KeyBindingsOptions<TControl extends string> {
  /** Controls which can never be left without a key */
  requiredControls?: TControl[];
  /** Keys which can not be bound to any control */
  reservedKeys?: string[];
}

/**
 * The character for the pressed key. Letter keys on layouts such as Cyrillic or
 * Greek, or combined with Option, fall back to the Latin letter of the key.
 */
export const resolveKey = (event: KeyboardEvent): string => {
  const key = event.key.toLowerCase();
  const letter = /^Key([A-Z])$/.exec(event.code)?.[1];
  const isNonAsciiCharacter = key.length === 1 && key.charCodeAt(0) > 127;

  return letter && isNonAsciiCharacter ? letter.toLowerCase() : key;
};

export const isBrowserShortcut = (event: KeyboardEvent, key: string): boolean =>
  event.metaKey || (event.ctrlKey && key !== 'control');

/**
 * Which key triggers which control, and the rules for changing it. Knows
 * nothing about listening to the keyboard, so anything which only needs to
 * match an event to a control can use it on its own.
 */
export class KeyBindings<TControl extends string> {
  private readonly bindings: KeyBindingRecord<TControl>;
  private readonly requiredControls: TControl[];
  private readonly reservedKeys: string[];

  public constructor(
    bindings: KeyBindingRecord<TControl>,
    options: KeyBindingsOptions<TControl> = {},
  ) {
    this.bindings = bindings;
    this.requiredControls = options.requiredControls ?? [];
    this.reservedKeys = options.reservedKeys ?? [];
  }

  public get(control: TControl): Readonly<KeyBinding> {
    return this.bindings[control];
  }

  public keyOf(control: TControl): Binding {
    return this.bindings[control].binding;
  }

  public groupOf(control: TControl): string | undefined {
    return this.bindings[control].group;
  }

  /**
   * Whether the keydown event is the control's key, for components which
   * handle the event themselves, such as a list moving with the arrow keys.
   * Key repeat counts and browser shortcuts do not.
   */
  public matches(control: TControl, event: KeyboardEvent): boolean {
    const binding = this.keyOf(control);
    const key = resolveKey(event);

    return (
      binding !== null && key === binding && !isBrowserShortcut(event, key)
    );
  }

  /**
   * A key already bound to another control in the same group is moved, with a
   * console warning. Locked and required controls can not lose their key this
   * way, and locked controls can not be rebound.
   */
  public setKeyBinding(bindingMap: BindingMap<TControl>): void {
    for (const [control, binding] of Object.entries(bindingMap) as [
      TControl,
      Binding,
    ][]) {
      const key = binding?.toLowerCase() ?? null;
      const target = this.bindings[control];
      if (target.locked) {
        console.warn(`"${target.label}" can not be rebound`);
        continue;
      }
      if (key !== null && this.reservedKeys.includes(key)) {
        console.warn(`Key "${key}" is reserved and can not be bound`);
        continue;
      }

      const unbound = this.requiredControls.find(required =>
        required === control
          ? key === null
          : key === this.bindings[required].binding &&
            target.group === this.bindings[required].group,
      );
      if (unbound) {
        console.warn(
          `"${this.bindings[unbound].label}" can not be left without a key`,
        );
        continue;
      }
      const others = Object.values<KeyBinding>(this.bindings).filter(
        other => other !== target && other.group === target.group,
      );
      const lockedOwner = others.find(
        other => other.locked && key !== null && other.binding === key,
      );
      if (lockedOwner) {
        console.warn(`"${lockedOwner.label}" can not be left without a key`);
        continue;
      }
      for (const other of others) {
        if (key !== null && other.binding === key) {
          console.warn(
            `Key "${key}" was bound to "${other.label}", moving it to "${target.label}"`,
          );
          other.binding = null;
        }
      }
      target.binding = key;
    }
  }
}
