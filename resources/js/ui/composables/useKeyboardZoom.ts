import {
  keyBindings,
  type Control,
} from '@/clientScripts/advclientKeyBindings';
import { nextTick, readonly, ref, type Ref } from 'vue';

export interface KeyboardZoomOptions {
  min?: number;
  max?: number;
  step?: number;
}

const directions: { control: Control; direction: number }[] = [
  { control: 'MAP_ZOOM_IN', direction: 1 },
  { control: 'MAP_ZOOM_OUT', direction: -1 },
];

/**
 * A zoom level changed by the map zoom keys, keeping what is in the middle of
 * the scrolling element there. Apply `zoom` to the element's content.
 */
export const useKeyboardZoom = (
  element: Readonly<Ref<HTMLElement | null>>,
  { min = 0.5, max = 2, step = 0.25 }: KeyboardZoomOptions = {},
) => {
  const zoom = ref(1);

  const zoomTo = async (level: number) => {
    const scroller = element.value;
    const ratio = level / zoom.value;
    if (!scroller || ratio === 1) return;

    const { scrollLeft, scrollTop, clientWidth, clientHeight } = scroller;
    zoom.value = level;
    await nextTick();
    scroller.scrollTo({
      left: (scrollLeft + clientWidth / 2) * ratio - clientWidth / 2,
      top: (scrollTop + clientHeight / 2) * ratio - clientHeight / 2,
    });
  };

  const onKeydown = (event: KeyboardEvent) => {
    const match = directions.find(({ control }) =>
      keyBindings.matches(control, event),
    );
    if (!match) return;

    event.preventDefault();
    const level = zoom.value + match.direction * step;
    void zoomTo(Math.min(Math.max(level, min), max));
  };

  return { zoom: readonly(zoom), onKeydown };
};
