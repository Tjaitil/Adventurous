/**
 * jsdom does not implement the native Popover API (showPopover/hidePopover/
 * togglePopover), so any component relying on it throws in tests. Call this
 * in a `beforeEach`/`beforeAll` for suites that render such components.
 *
 * jsdom does hide closed `[popover]` elements, so opening must also override
 * `display` for the content to be reachable by role queries.
 */
const setOpen = (element: HTMLElement, isOpen: boolean): void => {
  element.toggleAttribute('popover-open', isOpen);
  element.style.display = isOpen ? 'block' : '';
};

export function mockPopoverApi(): void {
  HTMLElement.prototype.showPopover = function (this: HTMLElement): void {
    setOpen(this, true);
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement): void {
    setOpen(this, false);
  };
  HTMLElement.prototype.togglePopover = function (
    this: HTMLElement,
    options?: boolean | { force?: boolean; source?: HTMLElement },
  ): boolean {
    const force =
      typeof options === 'object' ? options.force : (options as boolean);
    const shouldOpen = force ?? !this.hasAttribute('popover-open');
    setOpen(this, shouldOpen);
    return shouldOpen;
  };
}
