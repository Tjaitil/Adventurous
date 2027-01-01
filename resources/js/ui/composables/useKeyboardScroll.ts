import {
  keyBindings,
  type Control,
} from '@/clientScripts/advclientKeyBindings';
import { useEventListener } from '@vueuse/core';
import { onScopeDispose, type Ref } from 'vue';

export interface KeyboardScrollOptions {
  pixelsPerSecond?: number;
  /** Keeps a stalled frame from jumping across the map */
  maxFrameMs?: number;
}

type Direction = [x: number, y: number];

const directions: { control: Control; direction: Direction }[] = [
  { control: 'MAP_SCROLL_UP', direction: [0, -1] },
  { control: 'MAP_SCROLL_DOWN', direction: [0, 1] },
  { control: 'MAP_SCROLL_LEFT', direction: [-1, 0] },
  { control: 'MAP_SCROLL_RIGHT', direction: [1, 0] },
];

/**
 * Scrolls the element for as long as the map scroll keys are held, diagonally
 * when keys of both axes are. Call `onKeydown` and `onKeyup` from the element
 * which has focus, and `stop` when it loses it.
 */
export const useKeyboardScroll = (
  element: Readonly<Ref<HTMLElement | null>>,
  { pixelsPerSecond = 200, maxFrameMs = 50 }: KeyboardScrollOptions = {},
) => {
  /** Physical key to the direction it scrolls */
  const held = new Map<string, Direction>();
  let frame: number | null = null;
  let previousTime = 0;

  const stop = () => {
    held.clear();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };

  const step = (time: number) => {
    const elapsed = Math.min(Math.max(time - previousTime, 0), maxFrameMs);
    const distance = (pixelsPerSecond * elapsed) / 1000;
    previousTime = time;

    let left = 0;
    let top = 0;
    for (const [x, y] of held.values()) {
      left += x * distance;
      top += y * distance;
    }
    element.value?.scrollBy({ left, top });
    frame = requestAnimationFrame(step);
  };

  const onKeydown = (event: KeyboardEvent) => {
    // No keyup is sent for keys let go while one of these is down
    if (event.altKey || event.metaKey) {
      stop();
      return;
    }
    const match = directions.find(({ control }) =>
      keyBindings.matches(control, event),
    );
    if (!match) return;

    event.preventDefault();
    held.set(event.code || event.key, match.direction);
    if (frame === null) {
      previousTime = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  const onKeyup = (event: KeyboardEvent) => {
    held.delete(event.code || event.key);
    if (held.size === 0) stop();
  };

  useEventListener(window, 'blur', stop);
  onScopeDispose(stop);

  return { onKeydown, onKeyup, stop };
};
