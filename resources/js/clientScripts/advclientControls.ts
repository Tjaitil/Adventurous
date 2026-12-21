import type { KeyBindings } from '@/engine/KeyBindings';
import { Input, type PressListener } from '@/engine/Input';
import {
  createKeyBindings,
  keyBindings,
  type Control,
  type Scope,
} from './advclientKeyBindings';

export type { Control, Scope };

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

/**
 * The keyboard input of the game loop. Controls belong to a scope, and only
 * respond while their scope is the active one: arrow keys move the player in
 * `client` and navigate in `menu`. The scope follows where focus is: on the
 * game surface the game owns the keys, anywhere else a menu does.
 *
 * Menus which handle key events themselves only need the `KeyBindings`.
 */
export class AdvclientControls {
  private scope: Scope = 'client';
  private readonly input: Input<Control>;

  public constructor(private readonly keyBindings: KeyBindings<Control>) {
    this.input = new Input<Control>(keyBindings, {
      preHandleKeydown: event => this.preHandleKeydown(event),
    });
  }

  public attach(target: Window = window): void {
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

  public onPress(control: Control, listener: PressListener): () => void {
    return this.input.onPress(control, event => {
      if (this.isActive(control)) {
        listener(event);
      }
    });
  }

  public clearPressed(): void {
    this.input.clearPressed();
  }

  public readonly reset = (): void => {
    this.input.reset();
  };

  private isActive(control: Control): boolean {
    return this.keyBindings.groupOf(control) === this.scope;
  }

  private setScope(scope: Scope): void {
    if (scope === this.scope) return;
    this.scope = scope;
    this.input.reset();
  }

  private preHandleKeydown(event: KeyboardEvent): boolean {
    this.setScope(scopeOfTarget(event.target));

    // Menus use these keys to scroll and navigate
    if (this.scope === 'client' && scrollKeys.has(event.key.toLowerCase())) {
      event.preventDefault();
    }
    return true;
  }
}

export type GameInput = AdvclientControls;

export const createInput = (): GameInput =>
  new AdvclientControls(createKeyBindings());

export const input = new AdvclientControls(keyBindings);
