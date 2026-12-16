import { describe, expect, beforeEach, vi, test } from 'vitest';

const mocks = vi.hoisted(() => ({
  drawText: vi.fn(),
  resetTextLayer: vi.fn(),
  controls: {
    playerUp: false,
    playerRight: false,
    playerDown: false,
    playerLeft: false,
  },
}));

vi.mock('@/clientScripts/controls', () => ({ controls: mocks.controls }));
vi.mock('@/clientScripts/viewport', () => ({
  default: {
    width: 1000,
    height: 800,
    drawText: mocks.drawText,
    resetTextLayer: mocks.resetTextLayer,
  },
}));

import { pauseManager } from '@/clientScripts/pause';
import type { Game } from '@/advclient';

const createEngine = (properties: Partial<typeof Game.properties> = {}) => {
  const engine = {
    properties: {
      gameState: 'playing',
      inBuilding: false,
      device: 'pc',
      ...properties,
    },
    setGameState: vi.fn((state: string) => {
      engine.properties.gameState = state;
    }),
    start: vi.fn(),
    stop: vi.fn(),
  };
  return engine;
};

describe('pauseManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(mocks.controls, {
      playerUp: false,
      playerRight: false,
      playerDown: false,
      playerLeft: false,
    });
    document.body.innerHTML =
      '<div id="conversation-container" style="visibility: hidden"></div>';
  });

  const setup = (properties: Partial<typeof Game.properties> = {}) => {
    const engine = createEngine(properties);
    pauseManager.setup(engine as unknown as typeof Game);
    return engine;
  };

  test('pauseGame stops engine, sets pause state and draws text', () => {
    const engine = setup();

    pauseManager.pauseGame();

    expect(engine.stop).toHaveBeenCalledOnce();
    expect(engine.setGameState).toHaveBeenCalledWith('pause');
    expect(mocks.drawText).toHaveBeenCalledTimes(2);
  });

  test('pauseGame does not draw text while loading', () => {
    const engine = setup({ gameState: 'loading' });

    pauseManager.pauseGame();

    expect(engine.stop).toHaveBeenCalledOnce();
    expect(mocks.drawText).not.toHaveBeenCalled();
  });

  test('pauseGame is ignored in a building', () => {
    const engine = setup({ inBuilding: true });

    expect(pauseManager.pauseGame()).toBe(false);
    expect(engine.stop).not.toHaveBeenCalled();
  });

  test('pauseGame is ignored during a conversation', () => {
    const engine = setup();
    document.body.innerHTML =
      '<div id="conversation-container" style="visibility: visible"></div>';

    expect(pauseManager.pauseGame()).toBe(false);
    expect(engine.stop).not.toHaveBeenCalled();
  });

  test('pauseGame is ignored while moving on pc', () => {
    const engine = setup();
    mocks.controls.playerLeft = true;

    expect(pauseManager.pauseGame()).toBe(false);
    expect(engine.stop).not.toHaveBeenCalled();
  });

  test('pauseGame pauses on mobile', () => {
    const engine = setup({ device: 'mobile' });

    pauseManager.pauseGame();

    expect(engine.stop).toHaveBeenCalledOnce();
  });

  test('resumeGame from pause clears text layer, sets playing and starts', () => {
    const engine = setup({ gameState: 'pause' });

    pauseManager.resumeGame();

    expect(mocks.resetTextLayer).toHaveBeenCalledOnce();
    expect(engine.setGameState).toHaveBeenCalledWith('playing');
    expect(engine.start).toHaveBeenCalledOnce();
  });

  test('resumeGame outside pause does not clear text layer', () => {
    const engine = setup({ gameState: 'conversation' });

    pauseManager.resumeGame();

    expect(mocks.resetTextLayer).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledOnce();
  });

  test('togglePause pauses when playing and resumes otherwise', () => {
    const engine = setup();

    pauseManager.togglePause();
    expect(engine.stop).toHaveBeenCalledOnce();

    pauseManager.togglePause();
    expect(engine.start).toHaveBeenCalledOnce();
  });
});
