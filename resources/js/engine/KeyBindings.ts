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

export type BindingChange<TControl extends string> = [
  control: TControl,
  binding: Binding,
];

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

const isKeyOf =
  <T extends string>(record: Record<T, unknown>) =>
  (key: string): key is T =>
    key in record;

/**
 * Which key triggers which control, and the rules for changing it. Knows
 * nothing about listening to the keyboard, so anything which only needs to
 * match an event to a control can use it on its own.
 */
export class KeyBindings<TControl extends string> {
  private readonly bindings: Map<TControl, KeyBinding>;
  private readonly requiredControls: TControl[];
  private readonly reservedKeys: string[];

  public constructor(
    bindings: KeyBindingRecord<TControl>,
    options: KeyBindingsOptions<TControl> = {},
  ) {
    this.bindings = new Map(
      Object.keys(bindings)
        .filter(isKeyOf(bindings))
        .map(control => [control, { ...bindings[control] }]),
    );
    this.requiredControls = options.requiredControls ?? [];
    this.reservedKeys = options.reservedKeys ?? [];
  }

  public get(control: TControl): Readonly<KeyBinding> {
    return this.entry(control);
  }

  public keyOf(control: TControl): Binding {
    return this.entry(control).binding;
  }

  public groupOf(control: TControl): string | undefined {
    return this.entry(control).group;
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
   * A key can only be bound to one control within a group, so binding a key which is
   * already bound to another control throws. Locked
   * controls can not be rebound, and required controls can not be unbound.
   */
  public setKeyBinding(...changes: BindingChange<TControl>[]): void {
    for (const [control, binding] of changes) {
      const key = binding?.toLowerCase() ?? null;
      const target = this.entry(control);
      if (target.locked) {
        throw new Error(`"${target.label}" can not be rebound`);
      }
      if (key === null && this.requiredControls.includes(control)) {
        throw new Error(`"${target.label}" can not be left without a key`);
      }
      if (key !== null && this.reservedKeys.includes(key)) {
        throw new Error(`Key "${key}" is reserved and can not be bound`);
      }

      const owner = [...this.bindings].find(
        ([other, { group, binding: otherKey }]) =>
          other !== control && group === target.group && otherKey === key,
      );
      if (key !== null && owner) {
        throw new Error(`Key "${key}" is already bound to "${owner[1].label}"`);
      }
      this.bindings.set(control, { ...target, binding: key });
    }
  }

  private entry(control: TControl): KeyBinding {
    const entry = this.bindings.get(control);
    if (!entry) {
      throw new Error(`Unknown control "${control}"`);
    }
    return entry;
  }
}
