import { describe, test, expect, beforeEach, vi, type Mock } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/vue';
import { createPinia } from 'pinia';
import '@testing-library/jest-dom/vitest';
import StockpilePage from '@/ui/buildings/StockpilePage.vue';
import { i18n } from '@/ui/main';
import { useInventoryStore } from '@/ui/stores/InventoryStore';
import { useItemActionMenuStore } from '@/ui/stores/ItemActionMenuStore';
import type { StockpileDataResponse } from '@/types/Stockpile';
import { buildingDataPreloader } from '@/ui/services/buildingDataPreloader';
import { AdvApi } from '@/AdvApi';
import { CustomFetchApi } from '@/CustomFetchApi';
import { mockPopoverApi } from '@/__tests__/mocks/popover';

vi.mock('@/AdvApi', () => ({
  AdvApi: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock('@/CustomFetchApi', () => ({
  CustomFetchApi: {
    post: vi.fn(),
  },
}));

const renderStockpilePage = () =>
  render(StockpilePage, {
    global: {
      plugins: [createPinia(), i18n],
    },
  });

const simulateBrowserClose = async (): Promise<void> => {
  const popover = document.getElementById('stck_menu') as HTMLElement;
  const event = new Event('beforetoggle');
  Object.assign(event, { newState: 'closed' });
  await fireEvent(popover, event);
};

const stockpileResponse: StockpileDataResponse = {
  data: {
    items: [{ item: 'iron ore', amount: 12 }],
  },
  meta: {
    max_slots: 60,
  },
};

describe('StockpilePage.vue', () => {
  beforeEach(() => {
    mockPopoverApi();
    buildingDataPreloader.clearCache();
    vi.clearAllMocks();
  });

  test('renders stockpile items and item slots count', async () => {
    vi.mocked(AdvApi.get).mockResolvedValue(stockpileResponse);
    renderStockpilePage();

    await waitFor(() => {
      expect(screen.getByText('Item slots: 1 / 60')).toBeInTheDocument();
    });

    expect(screen.getByText('Iron Ore')).toBeInTheDocument();
  });

  test('sends withdraw all payload from stockpile menu and refreshes state', async () => {
    vi.mocked(AdvApi.get).mockResolvedValue(stockpileResponse);
    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        data: { items: [] },
        meta: { max_slots: 60 },
      },
    });

    renderStockpilePage();

    await waitFor(() => {
      expect(screen.getByText('Iron Ore')).toBeInTheDocument();
    });

    const stockpileItemButton = screen.getByRole('button');
    await fireEvent.click(stockpileItemButton);
    await fireEvent.click(screen.getByText('Withdraw all'));

    expect(CustomFetchApi.post).toHaveBeenCalledWith('/stockpile/update', {
      item: 'iron ore',
      amount: 12,
      insert: false,
    });

    const inventoryStore = useInventoryStore();
    expect(inventoryStore.shouldUpdateInventory).toBe(true);
  });

  const openCustomAmountInput = async (): Promise<HTMLInputElement> => {
    vi.spyOn(AdvApi, 'get').mockResolvedValue(stockpileResponse);
    renderStockpilePage();

    await waitFor(() => {
      expect(screen.getByText('Iron Ore')).toBeInTheDocument();
    });
    await fireEvent.click(screen.getByRole('button'));
    await fireEvent.click(screen.getByText('Withdraw x'));

    // Vue ignores events fired in the same ms as the listener was attached
    await new Promise(resolve => setTimeout(resolve, 2));

    return screen.getByPlaceholderText<HTMLInputElement>('Withdraw x');
  };

  test('closes menu on escape from custom amount input', async () => {
    const input = await openCustomAmountInput();

    await simulateBrowserClose();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('keeps other keys in custom amount input from reaching window', async () => {
    const input = await openCustomAmountInput();
    const onWindowKeydown = vi.fn();
    window.addEventListener('keydown', onWindowKeydown);

    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(onWindowKeydown).not.toHaveBeenCalled();
    window.removeEventListener('keydown', onWindowKeydown);
  });

  test('reopens menu with options after custom amount was closed', async () => {
    const input = await openCustomAmountInput();
    await simulateBrowserClose();

    await fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('Withdraw all')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Withdraw x')).not.toBeInTheDocument();
  });

  const openMenu = async (): Promise<HTMLElement> => {
    vi.spyOn(AdvApi, 'get').mockResolvedValue(stockpileResponse);
    renderStockpilePage();

    await waitFor(() => {
      expect(screen.getByText('Iron Ore')).toBeInTheDocument();
    });
    await fireEvent.click(screen.getByRole('button'));
    await waitFor(() => {
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    return document.getElementById('stck_menu') as HTMLElement;
  };

  test('shows native popover and focuses anchor before opening', async () => {
    const showSpy = vi.spyOn(HTMLElement.prototype, 'showPopover');
    const popover = await openMenu();

    await waitFor(() => {
      expect(showSpy).toHaveBeenCalled();
    });
    expect(popover).toHaveAttribute('popover', 'auto');
    expect(popover).toHaveAttribute('popover-open');
  });

  test('hides native popover while focus is inside menu when closed from the menu', async () => {
    const hideSpy = vi.spyOn(HTMLElement.prototype, 'hidePopover');
    let focusedInsideOnHide = false;
    hideSpy.mockImplementation(function (this: HTMLElement) {
      focusedInsideOnHide = this.contains(document.activeElement);
      this.removeAttribute('popover-open');
    });
    await openMenu();
    await waitFor(() => {
      expect(screen.getByText('Withdraw 1')).toHaveFocus();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' });

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
    expect(hideSpy).toHaveBeenCalled();
    expect(focusedInsideOnHide).toBe(true);
  });

  test('focuses game surface when nothing is focused after close', async () => {
    const canvas = document.createElement('div');
    canvas.setAttribute('data-game-surface', '');
    canvas.tabIndex = -1;
    document.body.appendChild(canvas);
    await openMenu();
    await waitFor(() => {
      expect(screen.getByText('Withdraw 1')).toHaveFocus();
    });
    vi.spyOn(HTMLElement.prototype, 'hidePopover').mockImplementation(function (
      this: HTMLElement,
    ) {
      (document.activeElement as HTMLElement | null)?.blur();
    });

    await fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' });

    await waitFor(() => {
      expect(canvas).toHaveFocus();
    });
    canvas.remove();
  });

  test('does not show popover when closed before it could open', async () => {
    const showSpy = vi.spyOn(HTMLElement.prototype, 'showPopover');
    vi.spyOn(AdvApi, 'get').mockResolvedValue(stockpileResponse);
    renderStockpilePage();
    await waitFor(() => {
      expect(screen.getByText('Iron Ore')).toBeInTheDocument();
    });
    const store = useItemActionMenuStore();

    store.openMenu({
      item: 'iron ore',
      insert: false,
      target: screen.getByRole('button'),
    });
    store.closeMenu();
    await new Promise(resolve => setTimeout(resolve, 5));

    expect(showSpy).not.toHaveBeenCalled();
    expect(document.getElementById('stck_menu')).not.toHaveAttribute(
      'popover-open',
    );
  });

  test('repositions menu when same anchor is reopened', async () => {
    await openMenu();
    const anchor = useItemActionMenuStore().anchorTarget as HTMLElement;
    const rect = vi.spyOn(anchor, 'getBoundingClientRect');
    rect.mockReturnValue({ left: 10, top: 10 } as DOMRect);
    await simulateBrowserClose();
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    rect.mockReturnValue({ left: 40, top: 60 } as DOMRect);
    await fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
      expect(document.getElementById('stck_menu')).toHaveStyle({
        left: '40px',
        top: '80px',
      });
    });
  });

  test('focuses neighbouring item when anchor was removed by the action', async () => {
    vi.spyOn(AdvApi, 'get').mockResolvedValue({
      ...stockpileResponse,
      data: {
        items: [
          { item: 'iron ore', amount: 12 },
          { item: 'oak logs', amount: 3 },
        ],
      },
    });
    (CustomFetchApi.post as Mock).mockResolvedValue({
      data: {
        data: { items: [{ item: 'oak logs', amount: 3 }] },
        meta: { max_slots: 60 },
      },
    });
    renderStockpilePage();
    await waitFor(() => {
      expect(screen.getByText('Iron Ore')).toBeInTheDocument();
    });

    await fireEvent.click(screen.getAllByRole('button')[0]);
    await fireEvent.click(await screen.findByText('Withdraw all'));

    await waitFor(() => {
      expect(screen.queryByText('Iron Ore')).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByText('Oak Logs').closest('.item')).toHaveFocus();
    });
  });
});
