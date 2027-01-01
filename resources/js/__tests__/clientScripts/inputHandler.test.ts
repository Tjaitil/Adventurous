import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useMapStore } from '@/ui/stores/MapStore';

const mocks = vi.hoisted(() => ({
  tutorial: { onGoing: false },
  addMessage: vi.fn<() => void>(),
}));

vi.mock('@/utilities/itemTitle', () => ({ itemTitle: {} }));
vi.mock('@/clientScripts/tutorial', () => ({ tutorial: mocks.tutorial }));
vi.mock('@/utilities/GameLogger', () => ({
  GameLogger: { addMessage: mocks.addMessage },
}));
vi.mock('@/clientScripts/gamePieces', () => ({ GamePieces: {} }));
vi.mock('@/devtools/ModuleTester', () => ({
  ModuleTester: vi.fn<() => void>(),
  addModuleTester: vi.fn<() => void>(),
}));
vi.mock('@/buildingScripts/travelbureau', () => ({ default: {} }));
vi.mock('@/buildingScripts/bakery', () => ({ default: {} }));
vi.mock('@/buildingScripts/mine', () => ({ default: {} }));
vi.mock('@/buildingScripts/crops', () => ({ default: {} }));
vi.mock('@/buildingScripts/zinsstore', () => ({ default: {} }));
vi.mock('@/buildingScripts/merchant', () => ({ default: {} }));
vi.mock('@/buildingScripts/smithy', () => ({ default: {} }));
vi.mock('@/buildingScripts/archeryshop', () => ({ default: {} }));
vi.mock('@/gamepieces/Character', () => ({ Character: class {} }));
vi.mock('@/gamepieces/Building', () => ({ Building: class {} }));

import { inputHandler } from '@/clientScripts/inputHandler';
import type { Building } from '@/gamepieces/Building';
import { gameEventBus } from '@/gameEventsBus';
import {
  createInput as createGameInput,
  type Control,
} from '@/clientScripts/advclientControls';

describe('inputHandler.interactBuilding', () => {
  const fetchBuilding = vi
    .spyOn(inputHandler, 'fetchBuilding')
    .mockImplementation(async () => {});

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tutorial.onGoing = false;
    inputHandler.buildingMatch = { displayName: 'bakery' } as Building;
  });

  test('enters the building the player is standing by', () => {
    inputHandler.interactBuilding(false);

    expect(fetchBuilding).toHaveBeenCalledWith('bakery');
  });

  test('does nothing away from buildings', () => {
    inputHandler.buildingMatch = undefined;

    inputHandler.interactBuilding(false);

    expect(fetchBuilding).not.toHaveBeenCalled();
  });

  test('does nothing when already in a building', () => {
    inputHandler.interactBuilding(true);

    expect(fetchBuilding).not.toHaveBeenCalled();
  });

  test('does not enter buildings during the tutorial', () => {
    mocks.tutorial.onGoing = true;

    inputHandler.interactBuilding(false);

    expect(fetchBuilding).not.toHaveBeenCalled();
    expect(mocks.addMessage).toHaveBeenCalledOnce();
  });
});

describe('inputHandler.handleInput', () => {
  const createInput = (pressed: Control) => {
    const input = createGameInput();
    input.isPressed = control => control === pressed;
    return input;
  };

  test.each([
    ['PLAYER_START_CONVERSATION', 'interactCharacter'],
    ['PLAYER_ENTER_BUILDING', 'interactBuilding'],
  ] as const)('runs the action for %s', (control, method) => {
    const action = vi.spyOn(inputHandler, method).mockImplementation(() => {});

    inputHandler.handleInput(createInput(control), false);

    expect(action).toHaveBeenCalledOnce();
    action.mockRestore();
  });

  test('opens the map on PLAYER_OPEN_MAP', () => {
    setActivePinia(createPinia());

    inputHandler.handleInput(createInput('PLAYER_OPEN_MAP'), false);

    expect(useMapStore().isMapVisible).toBe(true);
  });

  test('leaves the map closed without a press', () => {
    setActivePinia(createPinia());

    inputHandler.handleInput(createInput('PLAYER_ATTACK'), false);

    expect(useMapStore().isMapVisible).toBe(false);
  });
});

describe('inputHandler.fetchBuilding', () => {
  test('announces the entered building', async () => {
    vi.restoreAllMocks();
    const listener = vi.fn<(payload: { building: string }) => void>();
    const unsubscribe = gameEventBus.subscribe('BUILDING_ENTERED', listener);

    await inputHandler.fetchBuilding('stockpile');

    expect(listener).toHaveBeenCalledWith({ building: 'stockpile' });
    unsubscribe();
  });
});
