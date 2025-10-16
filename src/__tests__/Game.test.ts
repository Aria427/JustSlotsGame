/**
 * Unit tests for the Game class (Game.ts).
 *
 * TEST COVERAGE:
 * 1. PixiJS Application initialization with correct configuration
 * 2. Asset loading via AssetLoader
 * 3. Component setup (SlotMachine, UI) and scene graph construction
 * 4. Game loop setup via PixiJS ticker
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

/**
 * Mock PixiJS Application class (v7)
 * Simulates the core PixiJS app with view, stage, ticker, screen, and renderer properties
 */
class MockApplication {
  view = document.createElement('canvas');
  stage = { addChild: jest.fn(), scale: { set: jest.fn() }, position: { set: jest.fn() }, pivot: { set: jest.fn() } };
  ticker = { add: jest.fn() };
  screen = { width: 1280, height: 800 };
  renderer = { resize: jest.fn() };

  constructor(_options?: Record<string, unknown>) {
    // In v7, the constructor is synchronous and accepts options directly
  }
}

// Mock PixiJS to avoid importing the entire library in tests
jest.mock('pixi.js', () => ({
  Application: MockApplication,
}));

// Mock AssetLoader to avoid actual file loading
const mockLoadAssets = jest.fn<() => Promise<void>>();
mockLoadAssets.mockResolvedValue(void 0);

jest.mock('../utils/AssetLoader', () => ({
  AssetLoader: jest.fn().mockImplementation(() => ({
    loadAssets: mockLoadAssets,
  })),
}));

// Mock SlotMachine with container and update method
const mockSlotMachineContainer = { addChild: jest.fn() };
const mockSlotMachineUpdate = jest.fn();

jest.mock('../slots/SlotMachine', () => ({
  SlotMachine: jest.fn().mockImplementation(() => ({
    container: mockSlotMachineContainer,
    update: mockSlotMachineUpdate,
  })),
}));

// Mock UI with container
const mockUIContainer = { addChild: jest.fn() };

jest.mock('../ui/UI', () => ({
  UI: jest.fn().mockImplementation(() => ({
    container: mockUIContainer,
  })),
}));

/**
 * Test Suite for Game.ts
 */
describe('Game', () => {
  let Game: typeof import('../Game').Game;

  beforeEach(async () => {
    // Clear all mock call history
    jest.clearAllMocks();

    // Reset module cache to get fresh Game class instance
    jest.resetModules();

    // Create a fresh DOM container for the game
    document.body.innerHTML = '<div id="game-container"></div>';

    // Import Game class after mocks are set up
    const GameModule = await import('../Game');
    Game = GameModule.Game;
  });

  /**
   * TEST: PixiJS Application initialization
   *
   * WHY: The Game class must create and initialize a PixiJS Application
   * before any rendering can occur. The app property should be undefined
   * before initialize() is called (lazy initialization pattern).
   *
   * EXPECTED BEHAVIOUR:
   * 1. Game constructed with app = undefined
   * 2. initialize() called
   * 3. app is created (synchronously in v7)
   * 4. app view is added to DOM
   */
  it('should initialize PixiJS application', async () => {
    const game = new Game() as unknown as {app?: MockApplication; initialize: () => Promise<void>};

    // App should not exist before initialize()
    expect(game.app).toBeUndefined();

    // Call initialize to set up the application
    await game.initialize();

    // App should now be defined
    expect(game.app).toBeDefined();
    expect(game.app?.view).toBeDefined();
  });

  /**
   * TEST: Asset loading
   *
   * WHY: All game assets (textures, spines, sounds) must be loaded
   * before the game can start. AssetLoader.loadAssets() should be
   * called during Game initialization.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Game.initialize() called
   * 2. AssetLoader instance created
   * 3. AssetLoader.loadAssets() invoked
   * 4. Assets available for use by game components
   */
  it('should load assets', async () => {
    const game = new Game();
    await game.initialize();

    // Verify asset loading was triggered
    expect(mockLoadAssets).toHaveBeenCalled();
  });

  /**
   * TEST: Game component creation and scene graph setup
   *
   * WHY: The Game class orchestrates creation of SlotMachine and UI,
   * and must add them to the PixiJS stage in the correct order
   * (SlotMachine first, then UI on top).
   *
   * EXPECTED BEHAVIOUR:
   * 1. SlotMachine instance created and stored in game.slotMachine
   * 2. UI instance created and stored in game.ui
   * 3. SlotMachine container added to stage
   * 4. UI container added to stage (rendered on top)
   */
  it('should create game components', async () => {
    const game = new Game() as unknown as {
      app: MockApplication;
      slotMachine?: unknown;
      ui?: unknown;
      initialize: () => Promise<void>;
    };
    await game.initialize();

    // Verify components are created and stored
    expect(game.slotMachine).toBeDefined();
    expect(game.ui).toBeDefined();

    // Verify containers are added to the stage
    expect(game.app.stage.addChild).toHaveBeenCalledWith(mockSlotMachineContainer);
    expect(game.app.stage.addChild).toHaveBeenCalledWith(mockUIContainer);
  });

  /**
   * TEST: Game loop setup and delta time propagation
   *
   * WHY: The game loop drives all animations and updates. PixiJS ticker
   * should call a callback every frame, which should propagate deltaTime
   * to the SlotMachine for smooth, frame-rate independent animations.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Ticker.add() called with update callback
   * 2. When ticker fires, callback receives deltaTime
   * 3. SlotMachine.update(deltaTime) is called
   * 4. Animations update based on deltaTime (1.0 = 60fps, 2.0 = 30fps)
   */
  it('should set up game loop', async () => {
    const game = new Game() as unknown as { app: MockApplication; initialize: () => Promise<void> };
    await game.initialize();

    // Verify ticker callback was registered
    expect(game.app.ticker.add).toHaveBeenCalledWith(expect.any(Function));

    // Extract the update callback from the mock
    // In PixiJS v7, ticker callbacks receive deltaTime as a number directly
    const updateCallback = (game.app.ticker.add as jest.Mock).mock.calls[0][0] as (deltaTime: number) => void;

    // Simulate a frame with deltaTime = 1.5 (slower than 60fps)
    updateCallback(1.5);

    // Verify SlotMachine.update() received the deltaTime
    expect(mockSlotMachineUpdate).toHaveBeenCalledWith(1.5);
  });
});
