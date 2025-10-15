/**
 * Unit tests for the application entry point (index.ts).
 *
 * TEST COVERAGE:
 * 1. DOMContentLoaded event listener registration
 * 2. Game class instantiation and initialize() method call on page load
 * 3. Error handling for initialization failures
 *
 * KEY CHANGE TESTED:
 * - Method name changed from init() to initialize()
 * - Why: Better reflects that this is the main entry point handling both PixiJS app initialization AND asset loading
 *
 * WHY THESE TESTS MATTER:
 * - Entry point is critical - if this fails, nothing works
 * - Tests ensure proper browser lifecycle integration
 * - Validates async initialization pattern
 * - Prevents regressions if refactored
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

// Mock Game class
const mockInitialize = jest.fn<() => Promise<void>>();

// Track Game constructor calls
let gameInstances: any[] = [];

class MockGame {
  constructor() {
    gameInstances.push(this);
  }

  initialize = mockInitialize;
}

// Mock the Game module
jest.mock('../Game', () => ({
  Game: MockGame,
}));

/**
 * Test Suite for index.ts
 */
describe('Application Entry Point (index.ts)', () => {
  // Store original window properties
  let originalAddEventListener: typeof window.addEventListener;
  let originalConsoleLog: typeof console.log;
  let originalConsoleError: typeof console.error;

  beforeEach(() => {
    // Clear all mock call history
    jest.clearAllMocks();
    gameInstances = [];

    // Reset module cache to re-execute index.ts
    jest.resetModules();

    // Store original methods
    originalAddEventListener = window.addEventListener;
    originalConsoleLog = console.log;
    originalConsoleError = console.error;

    // Setup mocks
    mockInitialize.mockResolvedValue(void 0);
  });

  afterEach(() => {
    // Restore original methods
    window.addEventListener = originalAddEventListener;
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  });

  /**
   * TEST: DOMContentLoaded listener registration
   *
   * WHY: Application must wait for DOM to be ready before initializing
   * Trying to access DOM elements before DOMContentLoaded will fail
   *
   * BROWSER LIFECYCLE:
   * 1. HTML parsed
   * 2. DOMContentLoaded fired
   * 3. Our code runs (safe to access DOM)
   */
  it('should register DOMContentLoaded event listener', () => {
    // Spy on addEventListener
    const addEventListenerSpy = jest.spyOn(window, 'addEventListener');

    // Import index.ts (triggers event listener registration)
    require('../index');

    // Verify DOMContentLoaded listener was registered
    expect(addEventListenerSpy).toHaveBeenCalledWith(
      'DOMContentLoaded',
      expect.any(Function)
    );
  });

  /**
   * TEST: Game instantiation and initialization on DOMContentLoaded
   *
   * WHY: Game should only be created after DOM is ready
   * This prevents errors from missing DOM elements
   *
   * SEQUENCE:
   * 1. DOMContentLoaded fires
   * 2. Game class constructed
   * 3. Game.initialize() called 
   */
  it('should create Game instance and call initialize() when DOM is ready', async () => {
    // Capture the DOMContentLoaded handler
    let domContentLoadedHandler: Function | null = null;

    jest.spyOn(window, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'DOMContentLoaded') {
        domContentLoadedHandler = handler as Function;
      }
    });

    // Import index.ts
    require('../index');

    // Verify handler was registered
    expect(domContentLoadedHandler).not.toBeNull();

    // No Game instance yet (waiting for DOMContentLoaded)
    expect(gameInstances.length).toBe(0);

    // Trigger DOMContentLoaded
    domContentLoadedHandler!();

    // Now Game should be instantiated
    expect(gameInstances.length).toBe(1);

    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 0));

    // Verify initialize() was called (not init())
    expect(mockInitialize).toHaveBeenCalled();
  });

  /**
   * TEST: Error handling for initialization failures
   *
   * WHY: Initialization can fail (asset loading errors, WebGL not supported, etc.)
   * Errors should be caught and logged, not crash the page
   *
   * GRACEFUL DEGRADATION:
   * - Error logged to console for debugging
   * - Page remains functional (doesn't crash)
   * - User sees error message (via console)
   */
  it('should catch and log initialization errors', async () => {
    // Setup console.error spy
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    // Make initialize reject with error
    const testError = new Error('Asset loading failed');
    mockInitialize.mockRejectedValue(testError);

    // Capture the DOMContentLoaded handler
    let domContentLoadedHandler: Function | null = null;

    jest.spyOn(window, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'DOMContentLoaded') {
        domContentLoadedHandler = handler as Function;
      }
    });

    // Import index.ts
    require('../index');

    // Trigger DOMContentLoaded
    domContentLoadedHandler!();

    // Wait for promise rejection handling
    await new Promise(resolve => setTimeout(resolve, 10));

    // Verify error was logged
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to initialize game:',
      testError
    );

    consoleErrorSpy.mockRestore();
  });
});