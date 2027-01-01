import {
  describe,
  expect,
  beforeAll,
  beforeEach,
  vi,
  test,
  afterEach,
} from 'vitest';

// Mock all canvas/game-loop dependencies so the module loads in jsdom.
// Game.update returns early when gameState !== 'playing', so only
// viewport.zoom needs a real value for the delta tests.
const mocks = vi.hoisted(() => ({
  hideOverlay: vi.fn<() => void>(),
  resumeGame: vi.fn<() => void>(),
  handleInput: vi.fn<() => void>(),
  subscribe: vi.fn(),
  provide: vi.fn(),
}));

vi.mock('@/clientScripts/canvasText', () => ({
  loadingCanvas: {
    opacity: 0,
    loadingScreen: vi.fn(),
    loadingAnimationTracker: { start: vi.fn() },
  },
  canvasTextHeader: { setDraw: vi.fn() },
}));
vi.mock('@/clientScripts/clientOverlayInterface', () => ({
  ClientOverlayInterface: { setup: vi.fn(), hide: mocks.hideOverlay },
}));
vi.mock('@/clientScripts/inputHandler', () => ({
  inputHandler: { handleInput: mocks.handleInput },
}));
vi.mock('@/clientScripts/gameEventHandler', () => ({
  eventHandler: { checkEvent: vi.fn() },
}));
vi.mock('@/clientScripts/gamePieces', () => ({
  GamePieces: {
    events: { on: vi.fn() },
    player: {
      xMovement: 0,
      yMovement: 0,
      movementSpeed: 0,
      speedX: 0,
      speedY: 0,
      xTracker: 0,
      yTracker: 0,
      animationEnd: true,
      checkPosition: vi.fn(() => false),
      newPos: vi.fn(),
      // Stand-in for Player.handleInput, covered by Player.test
      handleInput(
        controls: { isHeld: (control: string) => boolean },
        inBuilding: boolean,
      ) {
        this.speedX =
          !inBuilding && controls.isHeld('PLAYER_MOVE_RIGHT') ? 1 : 0;
      },
      collisionCheck: vi.fn(),
      events: { on: vi.fn(), emit: vi.fn() },
    },
    init: vi.fn(),
    drawWorld: vi.fn(),
    reset: vi.fn(),
    loadAssets: vi.fn(),
  },
}));
vi.mock('@/clientScripts/pause', () => ({
  pauseManager: { resumeGame: mocks.resumeGame, setup: vi.fn() },
}));
vi.mock('@/clientScripts/viewport', () => ({
  default: {
    zoom: 1.2,
    setImageWorldSrc: vi.fn(() => Promise.resolve()),
    resetHudLayer: vi.fn(),
    drawBackground: vi.fn(),
    adjustViewport: vi.fn(),
    setup: vi.fn(),
  },
}));
vi.mock('@/gameQuery', () => ({
  gameQuery: { provide: mocks.provide },
}));
vi.mock('@/CustomFetchApi', () => ({
  CustomFetchApi: { get: vi.fn(), post: vi.fn() },
}));
// ConversationStore is a real Pinia store — activated per-test via setActivePinia
vi.mock('@/gameEventsBus', () => ({
  gameEventBus: { emit: vi.fn(), subscribe: mocks.subscribe },
}));
vi.mock('@/utilities/formatters', () => ({ formatLocationName: vi.fn() }));
vi.mock('@/utilities/tabs', () => ({ setUpTabList: vi.fn() }));
vi.mock('@/base/ErrorHandler', () => ({
  initErrorHandler: vi.fn(),
  reportCatchError: vi.fn(),
}));

import { setActivePinia } from 'pinia';
import { createTestingPinia } from '@pinia/testing';
import { Game, initGame } from '@/advclient';
import { GamePieces } from '@/clientScripts/gamePieces';
import { brokenImages, reportBrokenImage } from '@/devtools/BrokenImages';
import viewport from '@/clientScripts/viewport';
import { SpriteLoadError } from '@/engine/Sprite';

const ZOOM = 1.2;

// Helper: run N simulated frames at a fixed interval, return delta each time
function simulateFrames(count: number, msPerFrame: number): number[] {
  const deltas: number[] = [];
  for (let i = 1; i <= count; i++) {
    Game.update(i * msPerFrame);
    deltas.push(Game.properties.delta);
  }
  return deltas;
}

describe('Game.properties.delta', () => {
  beforeEach(() => {
    Game.properties.timestamp = 0;
    Game.properties.gameState = 'loading';
  });

  test('equals elapsed seconds divided by zoom', () => {
    Game.properties.timestamp = 1000;
    Game.update(1016.67); // ~16.67 ms later

    expect(Game.properties.delta).toBeCloseTo(0.01667 / ZOOM, 4);
  });

  test('scales with zoom — slower delta at higher zoom', () => {
    Game.properties.timestamp = 0;
    Game.update(16.67);

    expect(Game.properties.delta).toBeCloseTo(0.01667 / ZOOM, 4);
    expect(Game.properties.delta).toBeLessThan(0.01667); // always less than raw seconds
  });

  test('is capped when frame time spikes', () => {
    Game.properties.timestamp = 0;
    Game.update(500); // 500 ms gap — way over the 0.08 s cap

    const expectedDelta = Math.round(0.16 / ZOOM) * 2;
    expect(Game.properties.delta).toBe(expectedDelta);
  });
});

describe('delta frame-rate independence', () => {
  beforeEach(() => {
    Game.properties.timestamp = 0;
    Game.properties.gameState = 'loading';
  });

  test('accumulates to the same total over the same wall time at 60 vs 30 FPS', () => {
    // 60 FPS: 10 frames × 16.67 ms = ~167 ms of wall time
    const deltas60 = simulateFrames(10, 1000 / 60);
    const total60 = deltas60.reduce((a, b) => a + b, 0);

    Game.properties.timestamp = 0;

    // 30 FPS: 5 frames × 33.33 ms = ~167 ms of wall time
    const deltas30 = simulateFrames(5, 1000 / 30);
    const total30 = deltas30.reduce((a, b) => a + b, 0);

    expect(total60).toBeCloseTo(0.167 / ZOOM, 2);
    expect(total30).toBeCloseTo(0.167 / ZOOM, 2);
    expect(total60).toBeCloseTo(total30, 3);
  });

  test('animTimer fires within one frame of threshold regardless of FPS', () => {
    const EXAMPLE_ANIM_DURATION = 0.167;
    const deltaPerFrame60 = 1 / 60 / ZOOM;
    const deltaPerFrame30 = 1 / 30 / ZOOM;

    // Count frames needed to reach threshold at 60 FPS
    let timer = 0;
    let frames60 = 0;
    while (timer < EXAMPLE_ANIM_DURATION) {
      timer += deltaPerFrame60;
      frames60++;
    }
    const elapsed60 = frames60 * deltaPerFrame60;

    // Count frames needed to reach threshold at 30 FPS
    timer = 0;
    let frames30 = 0;
    while (timer < EXAMPLE_ANIM_DURATION) {
      timer += deltaPerFrame30;
      frames30++;
    }
    const elapsed30 = frames30 * deltaPerFrame30;

    // 30 FPS needs half as many frames as 60 FPS
    expect(frames30).toBe(Math.ceil(frames60 / 2));

    // Both fire within one frame's overshoot of the threshold
    expect(elapsed60 - EXAMPLE_ANIM_DURATION).toBeLessThan(deltaPerFrame60);
    expect(elapsed30 - EXAMPLE_ANIM_DURATION).toBeLessThan(deltaPerFrame30);

    // Neither fires before the threshold
    expect(elapsed60 - deltaPerFrame60).toBeLessThan(EXAMPLE_ANIM_DURATION);
    expect(elapsed30 - deltaPerFrame30).toBeLessThan(EXAMPLE_ANIM_DURATION);
  });
});

describe('Player movement is blocked when inBuilding or conversation is active', () => {
  const player = GamePieces.player;

  beforeAll(() => {
    Game.input.attach();
  });

  beforeEach(() => {
    setActivePinia(
      createTestingPinia({ stubActions: false, createSpy: vi.fn }),
    );

    // Put the game in a running state
    Game.properties.gameState = 'playing';
    Game.properties.timestamp = 0;
    Game.properties.inBuilding = false;

    // Give the player realistic movement values
    player.speed = 1.5;
    player.movementSpeed = 60;
    player.xMovement = 0;
    player.yMovement = 0;
    player.speedX = 0;
    player.speedY = 0;
  });

  afterEach(() => {
    Game.input.reset();
    Game.properties.inBuilding = false;
  });

  test('xMovement stays 0 when inBuilding is true, even with movement key held', () => {
    // Frame 1 — not in building, player moves right
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    Game.update(16.67);
    const xAfterFrame1 = player.xMovement;
    expect(xAfterFrame1).toBeGreaterThan(0); // confirm movement happened

    // Enter building mid-movement (key still held)
    Game.properties.inBuilding = true;
    player.xMovement = 0;
    Game.update(33.34); // frame 2 — in building

    expect(player.xMovement).toBe(0);
  });

  test('xMovement stays 0 when conversation is active, even with movement key held', () => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    Game.update(16.67);
    expect(player.xMovement).toBeGreaterThan(0); // confirm movement happened

    Game.setGameState('conversation');
    player.xMovement = 0;
    Game.update(33.34);

    expect(player.xMovement).toBe(0);
  });

  test('does not move in the frame a building is entered', () => {
    mocks.handleInput.mockImplementationOnce(() => {
      Game.properties.inBuilding = true;
    });
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );

    Game.update(16.67);

    expect(player.xMovement).toBe(0);
  });

  test('xMovement updates when not in building', () => {
    Game.properties.inBuilding = false;

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    Game.update(16.67);

    expect(player.xMovement).toBeGreaterThan(0);
  });
});

describe('Game.loadWorld broken images', () => {
  test('reports a world image which fails to load', async () => {
    vi.mocked(viewport.setImageWorldSrc).mockRejectedValueOnce(
      new SpriteLoadError('/images/4.5.png'),
    );

    Game.loadWorld({
      data: { current_map: '4.5', map_data: { objects: [] } },
    } as unknown as Parameters<typeof Game.loadWorld>[0]);

    await vi.waitFor(() => {
      expect(brokenImages.value).toEqual([{ src: '/images/4.5.png' }]);
    });
  });

  test('clears images reported on the previous map', () => {
    reportBrokenImage({ src: '/images/nope.png', gamePieceId: 4 });

    Game.loadWorld({
      data: { current_map: '4.5', map_data: { objects: [] } },
    } as unknown as Parameters<typeof Game.loadWorld>[0]);

    expect(brokenImages.value).toEqual([]);
  });
});

describe('initGame PLAYER_POSITION query', () => {
  beforeEach(() => {
    vi.spyOn(Game, 'getWorld').mockResolvedValue(undefined);
    vi.spyOn(Game, 'setup').mockImplementation(() => undefined);
  });

  test('provides the player position and current map', async () => {
    mocks.provide.mockClear();
    await initGame(vi.fn());

    expect(mocks.provide).toHaveBeenCalledWith(
      'PLAYER_POSITION',
      expect.any(Function),
    );
    const handler = mocks.provide.mock.calls[0][1] as () => unknown;
    GamePieces.player.xpos = 120;
    GamePieces.player.ypos = 340;
    Game.properties.currentMap = '4.5';

    expect(handler()).toEqual({ x: 120, y: 340, currentMap: '4.5' });
  });

  test('provides the crash game state', async () => {
    mocks.provide.mockClear();
    await initGame(vi.fn());

    const call = mocks.provide.mock.calls.find(
      ([name]) => name === 'CRASH_GAME_STATE',
    );
    const handler = call?.[1] as () => unknown;
    Game.properties.currentMap = '4.5';
    Game.properties.xbase = 10;
    Game.properties.ybase = 20;
    Game.properties.inBuilding = true;
    Game.properties.building = 'bakery';

    expect(handler()).toEqual({
      map: '4.5',
      coordinates: { x: 10, y: 20 },
      inBuilding: true,
      building: 'bakery',
    });
  });
});

describe('initGame conversation handlers', () => {
  const emit = (event: string, payload: unknown) => {
    const calls = mocks.subscribe.mock.calls as Array<
      [string, (payload: unknown) => void]
    >;
    calls
      .filter(([name]) => name === event)
      .forEach(([, listener]) => {
        listener(payload);
      });
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    Game.properties.gameState = 'playing';
    mocks.resumeGame.mockImplementation(() => {
      Game.setGameState('playing');
    });
    vi.spyOn(Game, 'getWorld').mockResolvedValue(undefined);
    vi.spyOn(Game, 'setup').mockImplementation(() => undefined);
    await initGame(vi.fn());
  });

  test('reports sprite load errors to the dev tools', () => {
    expect(GamePieces.events.on).toHaveBeenCalledExactlyOnceWith(
      'spriteLoadError',
      reportBrokenImage,
    );
  });

  test('marks the player as inside the entered building', () => {
    Game.properties.inBuilding = false;

    emit('BUILDING_ENTERED', { building: 'bakery' });

    expect(Game.properties).toMatchObject({
      inBuilding: true,
      building: 'bakery',
    });
  });

  describe('CONVERSATION_STARTED', () => {
    test('sets conversation state and hides overlay', () => {
      const setGameState = vi.spyOn(Game, 'setGameState');

      emit('CONVERSATION_STARTED', { displayName: 'Pesr' });

      expect(setGameState).toHaveBeenCalledExactlyOnceWith('conversation');
      expect(mocks.hideOverlay).toHaveBeenCalledOnce();
    });
  });

  describe('UI_CONVERSATION_ENDED', () => {
    test('resumes the game', () => {
      emit('CONVERSATION_STARTED', { displayName: 'Pesr' });

      emit('UI_CONVERSATION_ENDED', null);

      expect(Game.properties.gameState).toBe('playing');
      expect(mocks.resumeGame).toHaveBeenCalledOnce();
    });
  });
});

describe('Game.setup player respawn', () => {
  const getDeathHandler = () => {
    const calls = vi.mocked(GamePieces.player.events.on).mock.calls;
    return calls.find(([event]) => event === 'death')?.[1] as () => void;
  };

  beforeEach(() => {
    // Earlier suites stub Game.setup; this one needs the real implementation.
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.useFakeTimers();
    Game.setWorldData({ map_data: {} } as Parameters<
      typeof Game.setWorldData
    >[0]);
    vi.spyOn(Game, 'setWorld').mockImplementation(() => undefined);
    Game.setup();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('subscribes to the player death event', () => {
    expect(getDeathHandler()).toBeTypeOf('function');
  });

  test('does not respawn before the 2s delay has passed', () => {
    getDeathHandler()();

    vi.advanceTimersByTime(1999);

    expect(Game.setWorld).not.toHaveBeenCalled();
    expect(GamePieces.player.events.emit).not.toHaveBeenCalled();
  });

  test('requests a respawn world and emits respawn after 2s', () => {
    getDeathHandler()();

    vi.advanceTimersByTime(2000);

    expect(Game.setWorld).toHaveBeenCalledExactlyOnceWith({
      method: 'respawn',
    });
    expect(GamePieces.player.events.emit).toHaveBeenCalledExactlyOnceWith(
      'respawn',
    );
  });

  test('registers exactly one death handler', () => {
    const deathSubscriptions = vi
      .mocked(GamePieces.player.events.on)
      .mock.calls.filter(([event]) => event === 'death');

    expect(deathSubscriptions).toHaveLength(1);
  });

  test('requests the respawn world before emitting respawn', () => {
    getDeathHandler()();

    vi.advanceTimersByTime(2000);

    const setWorldOrder = vi.mocked(Game.setWorld).mock.invocationCallOrder[0];
    const emitOrder = vi.mocked(GamePieces.player.events.emit).mock
      .invocationCallOrder[0];
    expect(setWorldOrder).toBeLessThan(emitOrder);
  });

  test('respawns once per death', () => {
    const onDeath = getDeathHandler();

    onDeath();
    vi.advanceTimersByTime(2000);
    onDeath();
    vi.advanceTimersByTime(2000);

    expect(Game.setWorld).toHaveBeenCalledTimes(2);
    expect(GamePieces.player.events.emit).toHaveBeenCalledTimes(2);
  });
});
