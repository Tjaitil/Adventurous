export const focusGameSurface = (): void => {
  document
    .querySelector<HTMLElement>('[data-game-surface]')
    ?.focus({ preventScroll: false });
};
