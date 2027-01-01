import { fireEvent, render, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import GameMap from '@/ui/components/HUD/GameMap.vue';
import { useMapStore } from '@/ui/stores/MapStore';
import { i18n } from '@/ui/main';
import { gameQuery } from '@/gameQuery';
import { reportError } from '@/ui/errorReporting';

vi.mock(import('@/ui/errorReporting'), () => ({
  reportError: vi.fn<(error: unknown) => void>(),
  registerErrorHandler: vi.fn<(callback: (error: unknown) => void) => void>(),
}));

const unregisters: Array<() => void> = [];

const providePlayerPosition = (position: {
  x: number;
  y: number;
  currentMap: string;
}) => {
  unregisters.push(gameQuery.provide('PLAYER_POSITION', () => position));
};

beforeEach(() => {
  vi.clearAllMocks();
  providePlayerPosition({ x: 0, y: 0, currentMap: '1.1' });
});

afterEach(() => {
  unregisters.forEach(unregister => {
    unregister();
  });
  unregisters.length = 0;
});

const renderGameMap = () => {
  const pinia = createPinia();
  setActivePinia(pinia);
  return render(GameMap, {
    props: { mapLocation: 'Tasnobil' },
    global: { plugins: [pinia, i18n] },
    attachTo: document.body,
  });
};

const mapContainer = (): HTMLElement =>
  document.getElementById('map_container') as HTMLElement;

const openMap = async () => {
  renderGameMap();
  useMapStore().toggleMapVisibility(true);
  await nextTick();
  const viewport = document.getElementById('map_content')
    ?.parentElement as HTMLElement;
  const scrollBy = vi.fn<(options: ScrollToOptions) => void>();
  viewport.scrollBy = scrollBy as HTMLElement['scrollBy'];
  return scrollBy;
};

const press = (key: string) =>
  fireEvent.keyDown(mapContainer(), { key, code: key });

const release = (key: string) =>
  fireEvent.keyUp(mapContainer(), { key, code: key });

/** The distance scrolled during the next 160ms */
const scrolled = (scrollBy: Awaited<ReturnType<typeof openMap>>) => {
  scrollBy.mockClear();
  vi.advanceTimersByTime(160);
  return scrollBy.mock.calls.reduce(
    (total, [{ left = 0, top = 0 }]) => ({
      left: total.left + left,
      top: total.top + top,
    }),
    { left: 0, top: 0 },
  );
};

const openZoomableMap = async () => {
  await openMap();
  const content = document.getElementById('map_content') as HTMLElement;
  const viewport = content.parentElement as HTMLElement;
  const scrollTo = vi.fn<(options: ScrollToOptions) => void>();
  viewport.scrollTo = scrollTo as HTMLElement['scrollTo'];
  return { content, viewport, scrollTo };
};

const pressTimes = async (key: string, times: number) => {
  await Promise.all(
    Array.from({ length: times }, () =>
      fireEvent.keyDown(mapContainer(), { key }),
    ),
  );
};

describe('gameMap.vue', () => {
  it('closes with the close button', async () => {
    expect.hasAssertions();

    renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();

    await fireEvent.click(
      screen.getByRole('button', { name: 'Close', hidden: true }),
    );

    expect(mapStore.isMapVisible).toBe(false);
  });

  it('closes with escape while focused', async () => {
    expect.hasAssertions();

    renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();
    await nextTick();

    await fireEvent.keyDown(mapContainer(), { key: 'Escape' });

    expect(mapStore.isMapVisible).toBe(false);
  });

  it('ignores escape while closed', async () => {
    expect.hasAssertions();

    renderGameMap();
    const mapStore = useMapStore();

    await fireEvent.keyDown(mapContainer(), { key: 'Escape' });

    expect(mapStore.isMapVisible).toBe(false);
  });

  it('closes map when clicking outside', async () => {
    expect.hasAssertions();

    renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();

    await fireEvent.pointerDown(document.body);
    await fireEvent.click(document.body);

    expect(mapContainer()).toHaveClass('invisible');
  });

  it('stays open when clicking inside', async () => {
    expect.hasAssertions();

    const { container } = renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();

    const map = container.querySelector('#map_container') as HTMLElement;
    await fireEvent.pointerDown(map);
    await fireEvent.click(map);

    expect(mapContainer()).not.toHaveClass('invisible');
  });

  it('focuses container when opened', async () => {
    expect.hasAssertions();

    const { container } = renderGameMap();
    const mapStore = useMapStore();

    mapStore.toggleMapVisibility(true);
    await nextTick();
    await nextTick();

    expect(container.querySelector('#map_container')).toHaveFocus();
  });

  it('closes on focusout to outside element', async () => {
    expect.hasAssertions();

    const { container } = renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();

    const map = container.querySelector('#map_container') as HTMLElement;
    await fireEvent.focusOut(map, { relatedTarget: document.body });

    expect(mapContainer()).toHaveClass('invisible');
  });

  it('stays open on focusout to element inside', async () => {
    expect.hasAssertions();

    const { container } = renderGameMap();
    const mapStore = useMapStore();
    mapStore.toggleMapVisibility(true);
    await nextTick();

    const map = container.querySelector('#map_container') as HTMLElement;
    const inner = map.querySelector('#toggle_icon_list_image') as HTMLElement;
    await fireEvent.focusOut(map, { relatedTarget: inner });

    expect(mapContainer()).not.toHaveClass('invisible');
  });

  it('places the marker from the queried position and map', async () => {
    expect.hasAssertions();

    unregisters.pop()?.();
    providePlayerPosition({ x: 1600, y: 800, currentMap: '3.2' });
    renderGameMap();
    useMapStore().toggleMapVisibility(true);
    await vi.waitFor(() => {
      expect(document.getElementById('map_player_marker')).toHaveStyle({
        left: String(1600 / 16 + 2 * 200 - 12.5) + 'px',
        top: String(800 / 16 + 1 * 200 - 12.5) + 'px',
      });
    });
  });

  it('centres on the player when opened', async () => {
    expect.hasAssertions();

    unregisters.pop()?.();
    providePlayerPosition({ x: 1600, y: 800, currentMap: '3.2' });
    renderGameMap();
    const viewport = document.getElementById('map_content')
      ?.parentElement as HTMLElement;
    Object.defineProperties(viewport, {
      clientWidth: { value: 400 },
      clientHeight: { value: 200 },
      scrollLeft: { value: 0, writable: true },
      scrollTop: { value: 0, writable: true },
    });

    useMapStore().toggleMapVisibility(true);

    await vi.waitFor(() => {
      expect([viewport.scrollLeft, viewport.scrollTop]).toStrictEqual([
        299.5, 149.5,
      ]);
    });
  });

  it('reports an error when no position provider is registered', async () => {
    expect.hasAssertions();

    unregisters.pop()?.();
    renderGameMap();

    useMapStore().toggleMapVisibility(true);
    await vi.waitFor(() => {
      expect(reportError).toHaveBeenCalledOnce();
    });
  });

  describe('keyboard scrolling', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['ArrowUp', 0, -1],
      ['ArrowDown', 0, 1],
      ['ArrowLeft', -1, 0],
      ['ArrowRight', 1, 0],
    ])('scrolls while %s is held', async (key, x, y) => {
      expect.hasAssertions();

      const scrollBy = await openMap();
      await press(key);
      const { left, top } = scrolled(scrollBy);

      expect(Math.sign(left)).toBe(x);
      expect(Math.sign(top)).toBe(y);
    });

    it('scrolls diagonally, then straight when one key is let go', async () => {
      expect.hasAssertions();

      const scrollBy = await openMap();
      await press('ArrowDown');
      await press('ArrowRight');
      const diagonal = scrolled(scrollBy);

      expect(diagonal.left).toBeGreaterThan(0);
      expect(diagonal.top).toBe(diagonal.left);

      await release('ArrowDown');
      const straight = scrolled(scrollBy);

      expect(straight.left).toBeGreaterThan(0);
      expect(straight.top).toBe(0);
    });

    it.each([
      ['the key is let go', () => release('ArrowDown')],
      ['the window loses focus', () => fireEvent.blur(window)],
      [
        'the map closes',
        () => nextTick(() => useMapStore().toggleMapVisibility(false)),
      ],
    ])('stops when %s', async (_, interrupt) => {
      expect.hasAssertions();

      const scrollBy = await openMap();
      await press('ArrowDown');
      await interrupt();
      await nextTick();

      expect(scrolled(scrollBy)).toStrictEqual({ left: 0, top: 0 });
    });

    it('leaves alt with an arrow key to the browser', async () => {
      expect.hasAssertions();

      const scrollBy = await openMap();
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
        cancelable: true,
      });
      await fireEvent(mapContainer(), event);

      expect(event.defaultPrevented).toBe(false);
      expect(scrolled(scrollBy)).toStrictEqual({ left: 0, top: 0 });
    });
  });

  describe('keyboard zooming', () => {
    it.each([
      ['+', 1, '1.25'],
      ['-', 1, '0.75'],
      ['+', 24, '6'],
      ['-', 10, '0.5'],
    ])('zooms with %s pressed %i times', async (key, times, zoom) => {
      expect.hasAssertions();

      const { content } = await openZoomableMap();
      await pressTimes(key, times);

      expect(content.dataset.zoom).toBe(zoom);
    });

    it('keeps the player marker the same size on screen', async () => {
      expect.hasAssertions();

      await openZoomableMap();
      await pressTimes('-', 2);

      expect(document.getElementById('map_player_marker')).toHaveStyle({
        transform: 'scale(2)',
      });
    });

    it('keeps the middle of the view in place', async () => {
      expect.hasAssertions();

      const { viewport, scrollTo } = await openZoomableMap();
      Object.defineProperties(viewport, {
        clientWidth: { value: 400 },
        clientHeight: { value: 200 },
        scrollLeft: { value: 600 },
        scrollTop: { value: 300 },
      });
      await pressTimes('+', 1);

      expect(scrollTo).toHaveBeenCalledExactlyOnceWith({
        left: 800,
        top: 400,
      });
    });

    it('leaves the browser zoom shortcut alone', async () => {
      expect.hasAssertions();

      const { content } = await openZoomableMap();
      const event = new KeyboardEvent('keydown', {
        key: '+',
        ctrlKey: true,
        cancelable: true,
      });
      await fireEvent(mapContainer(), event);

      expect(event.defaultPrevented).toBe(false);
      expect(content.dataset.zoom).toBe('1');
    });
  });
});
