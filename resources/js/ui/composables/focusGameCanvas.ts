export const focusGameCanvas = (): void => {
  document.getElementById('game_canvas')?.focus({ preventScroll: false });
};
