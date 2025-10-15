/**
 * Unit tests for the application entry point (index.ts).
 *
 * TEST COVERAGE:
 * 1. DOMContentLoaded event listener registration
 * 2. Game class instantiation and initialize() method call on page load
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

// Mock Game class
const mockInitialize = jest.fn<() => Promise<void>>();

// Track Game constructor calls
let gameInstances: MockGame[] = [];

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
   * EXPECTED BEHAVIOUR:
   * 1. HTML parsed
   * 2. DOMContentLoaded fired
   * 3. Our code runs (safe to access DOM)
   */
  it('should register DOMContentLoaded event listener', async () => {
    // Spy on addEventListener
    const addEventListenerSpy = jest.spyOn(window, 'addEventListener');

    // Import index.ts (triggers event listener registration)
    await import('../index');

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
   * EXPECTED BEHAVIOUR:
   * 1. DOMContentLoaded fires
   * 2. Game class constructed
   * 3. Game.initialize() called 
   */
  it('should create Game instance and call initialize() when DOM is ready', async () => {
    // Capture the DOMContentLoaded handler
    let domContentLoadedHandler: (() => void) | null = null;

    jest.spyOn(window, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'DOMContentLoaded') {
        domContentLoadedHandler = handler as () => void;
      }
    });

    // Import index.ts
    await import('../index');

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
});