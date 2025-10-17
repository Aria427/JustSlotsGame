/**
 * Unit tests for the SlotMachine class (SlotMachine.ts).
 *
 * TEST COVERAGE:
 * 1. PixiJS v7 Graphics API usage for background and masks
 * 2. Reel creation and masking for visual boundaries
 * 3. Delta time propagation to all reels during update
 * 4. Spin functionality with staggered timing and sound effects
 * 5. Win detection with minimum 3 consecutive matching symbols
 * 6. No win detection when symbols don't match (negative case)
 * 7. Win detection with all 4 reels matching (maximum win)
 * 8. Multiple winning lines detection with single sound trigger
 * 9. Reel spin sound stops when spin completes
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

/**
 * Mock PixiJS Graphics class
 * Simulates PixiJS v7 Graphics API for drawing shapes
 * Tracks beginFill(), drawRect(), and endFill() calls for verification
 */
class MockGraphics {
  private fillCalls: Array<{ color: number; alpha: number }> = [];
  private rectCalls: Array<{ x: number; y: number; width: number; height: number }> = [];

  beginFill(color: number, alpha: number = 1): this {
    this.fillCalls.push({ color, alpha });
    return this;
  }

  drawRect(x: number, y: number, width: number, height: number): this {
    this.rectCalls.push({ x, y, width, height });
    return this;
  }

  endFill(): this {
    return this;
  }

  getRectCalls(): Array<{ x: number; y: number; width: number; height: number }> {
    return this.rectCalls;
  }

  getFillCalls(): Array<{ color: number; alpha: number }> {
    return this.fillCalls;
  }

}

/**
 * Mock PixiJS Container
 * Holds child display objects and supports masking
 */
class MockContainer {
  children: Array<MockGraphics | MockContainer> = [];
  x = 0;
  y = 0;
  mask: MockGraphics | null = null;
  addChild(child: MockGraphics | MockContainer): void {
    this.children.push(child);
  }
}

/**
 * Mock PixiJS Application
 * Provides screen dimensions for layout calculations
 */
class MockApplication {
  screen = { width: 1280, height: 800 };
}

jest.mock('pixi.js', () => ({
  Graphics: MockGraphics,
  Container: MockContainer,
}));

/**
 * Mock Reel class
 * Simulates individual reel with container, update, and spin methods
 */
class MockReel {
  container = new MockContainer();
  update = jest.fn();
  startSpin = jest.fn();
  stopSpin = jest.fn();
  getSymbolAt = jest.fn((position: number) => `symbol${(position % 5) + 1}`);
  getVisibleSymbols = jest.fn(() => ['symbol1', 'symbol2', 'symbol3', 'symbol4', 'symbol5', 'symbol1']);
}

jest.mock('../../slots/Reel', () => ({
  Reel: MockReel,
}));

/**
 * Mock Spine Animation class
 * Simulates pixi-spine Spine object with skeleton, state, and animations
 */
class MockSpineAnimation {
  visible = false;
  skeleton = {
    data: {
      animations: [{ name: 'animation' }]
    }
  };
  state = {
    setAnimation: jest.fn(),
    addListener: jest.fn((listener: any) => {
      // Simulate immediate completion for testing
      if (listener.complete) {
        listener.complete();
      }
    }),
    hasAnimation: jest.fn((name: string) => name === 'idle')
  };
}

// Mock AssetLoader for textures and Spine animations
const mockGetTexture = jest.fn();
const mockGetSpine = jest.fn(() => new MockSpineAnimation());

jest.mock('../../utils/AssetLoader', () => ({
  AssetLoader: {
    getTexture: mockGetTexture,
    getSpine: mockGetSpine,
  },
}));

// Mock sound playback
const mockPlaySound = jest.fn();
const mockStopSound = jest.fn();

jest.mock('../../utils/sound', () => ({
  sound: { play: mockPlaySound, stop: mockStopSound },
}));

// Mock pixi-spine with a constructable Spine class used by SlotMachine
jest.mock('pixi-spine', () => ({
  Spine: MockSpineAnimation,
}));

/**
 * Test Suite for SlotMachine.ts
 */
describe('SlotMachine', () => {
  let SlotMachine: typeof import('../../slots/SlotMachine').SlotMachine;

  beforeEach(async () => {
    // Clear all mocks and reset modules
    jest.clearAllMocks();
    jest.resetModules();
    const SlotMachineModule = await import('../../slots/SlotMachine');
    SlotMachine = SlotMachineModule.SlotMachine;
  });

  /**
   * TEST: PixiJS v7 Graphics API usage
   *
   * WHY: PixiJS v7 uses the classic Graphics API with beginFill(), drawRect(), and endFill().
   * Using the wrong API will cause runtime errors.
   *
   * The SlotMachine uses Graphics to draw:
   * - Background rectangle (overlay)
   * - Masks for each reel (to hide symbols outside visible area)
   *
   * EXPECTED BEHAVIOUR:
   * 1. SlotMachine constructed
   * 2. Background Graphics object created
   * 3. beginFill() called with color and alpha
   * 4. drawRect() called to define rectangle shape
   * 5. endFill() called to complete the fill
   */
  it('should use PixiJS v7 Graphics API', () => {
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as { container: MockContainer };

    // Find Graphics object in container children
    const background = slotMachine.container.children.find((child) => child instanceof MockGraphics) as MockGraphics;

    // Verify Graphics object exists and was used correctly
    expect(background).toBeDefined();
    expect(background.getRectCalls().length).toBeGreaterThan(0);

    // Verify fill was called with proper structure (color and alpha)
    const fillCall = background.getFillCalls()[0];
    expect(fillCall).toBeDefined();
    expect(fillCall).toHaveProperty('color');
    expect(fillCall).toHaveProperty('alpha');
    expect(typeof fillCall.color).toBe('number');
    expect(typeof fillCall.alpha).toBe('number');
  });

  /**
   * TEST: Reel creation and masking
   *
   * WHY: The slot machine has # horizontal reels arranged vertically.
   * Each reel must have a mask to hide symbols that are outside the
   * visible reel area (creates clean boundaries).
   *
   * Without masks, symbols would be visible beyond the reel boundaries,
   * breaking the visual illusion of the slot machine frame.
   *
   * EXPECTED BEHAVIOUR:
   * 1. SlotMachine creates more than 1 reel
   * 2. Each reel container has a mask property assigned
   * 3. Each mask is a Graphics object (rectangular clipping region)
   */
  it('should create reels with masks', () => {
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as { reels: MockReel[] };

    // Verify reels created
    expect(slotMachine.reels.length).toBeGreaterThan(1);

    // Verify each reel has a Graphics mask
    slotMachine.reels.forEach((reel) => {
      expect(reel.container.mask).toBeDefined();
      expect(reel.container.mask).toBeInstanceOf(MockGraphics);
    });
  });

  /**
   * TEST: Delta time propagation to reels
   *
   * WHY: The game loop calls SlotMachine.update(deltaTime) every frame.
   * SlotMachine must propagate this deltaTime to all reels so they can
   * update their animations in a frame-rate independent manner.
   *
   * EXPECTED BEHAVIOUR:
   * 1. SlotMachine.update(#) called
   * 2. Each of the # reels receives update(#) call
   * 3. Reels use deltaTime to calculate movement
   */
  it('should update all reels', () => {
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as { reels: MockReel[]; update: (delta: number) => void };

    // Simulate game loop update with deltaTime 
    slotMachine.update(1.5);

    // Verify all reels received the deltaTime
    slotMachine.reels.forEach((reel) => {
      expect(reel.update).toHaveBeenCalledWith(1.5);
    });
  });

  /**
   * TEST: Spin functionality with staggered timing
   *
   * WHY: When spin is triggered:
   * 1. "Reel spin" sound should play immediately
   * 2. Reels should start spinning with staggered delays for visual appeal
   *
   * Staggering creates a cascading effect instead of all reels starting simultaneously.
   *
   * EXPECTED BEHAVIOUR:
   * 1. spin() called
   * 2. sound.play('Reel spin') called immediately
   * 3. After all timers complete, all reels have startSpin() called
   */
  it('should handle spin', () => {
    // Use fake timers to control setTimeout
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as { reels: MockReel[]; spin: () => void };

    // Trigger spin
    slotMachine.spin();

    // Verify sound played immediately
    expect(mockPlaySound).toHaveBeenCalledWith('Reel spin');

    // Fast-forward all timers
    jest.runAllTimers();

    // Verify all reels started spinning (after their delays)
    slotMachine.reels.forEach((reel) => {
      expect(reel.startSpin).toHaveBeenCalled();
    });

    // Restore real timers
    jest.useRealTimers();
  });

  /**
   * TEST: Win detection with minimum 3 consecutive matching symbols
   *
   * WHY: The game must detect wins by checking for at least 3 consecutive
   * matching symbols starting from the leftmost reel. The 4th reel doesn't
   * need to match - only the first 3 are required for a minimum win.
   *
   * This replaces the previous random 30% win chance with actual
   * symbol-based win detection logic.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Configure first 3 reels to match at a position, 4th differs
   * 2. Trigger spin completion (which calls checkWin internally)
   * 3. Win sound plays
   * 4. Win animation becomes visible, plays, and hides on completion
   * 5. Console logs winning information
   */
  it('should detect wins with minimum 3 consecutive matches', () => {
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as {
      reels: MockReel[];
      spin: () => void;
      winAnimation: MockSpineAnimation | null;
    };

    // First 3 reels match at position 1, 4th reel differs
    slotMachine.reels.forEach((reel, index) => {
      reel.getSymbolAt.mockImplementation((pos: number) => {
        if (pos === 1 && index < 3) return 'symbol5'; // First 3 match
        if (pos === 1 && index === 3) return 'symbol2'; // 4th differs
        return `symbol${(pos % 5) + 1}`;
      });
    });

    mockPlaySound.mockClear();

    // Trigger spin (this will eventually call checkWin when reels stop)
    slotMachine.spin();
    jest.runAllTimers(); // Complete all spin timers

    // Verify win sound was played
    expect(mockPlaySound).toHaveBeenCalledWith('win');

    // Verify win animation lifecycle if it exists
    if (slotMachine.winAnimation) {
      // Animation should have played (non-looping)
      expect(slotMachine.winAnimation.state.setAnimation).toHaveBeenCalledWith(0, 'animation', false);
      // Completion listener should have been added
      expect(slotMachine.winAnimation.state.addListener).toHaveBeenCalled();
      // After completion (mocked to trigger immediately), should be hidden
      expect(slotMachine.winAnimation.visible).toBe(false);
    }

    jest.useRealTimers();
  });

  /**
   * TEST: No win with non-matching symbols
   *
   * WHY: The game must NOT trigger win effects when there are fewer
   * than 3 consecutive matching symbols on any payline.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Configure reels with no matching patterns
   * 2. Trigger spin completion
   * 3. Win sound NOT played
   * 4. Win animation NOT triggered
   * 5. Console logs "No win this time"
   */
  it('should not detect win with non-matching symbols', () => {
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as {
      reels: MockReel[];
      spin: () => void;
    };

    // Configure reels with different symbols at each position
    slotMachine.reels.forEach((reel, reelIndex) => {
      reel.getSymbolAt.mockImplementation((pos: number) => {
        // Each reel returns different symbols, no matches possible
        return `symbol${(reelIndex + pos) % 5 + 1}`;
      });
    });

    // Clear previous mock calls
    mockPlaySound.mockClear();

    // Trigger spin
    slotMachine.spin();
    jest.runAllTimers();

    // Verify win sound was NOT played
    expect(mockPlaySound).not.toHaveBeenCalledWith('win');

    jest.useRealTimers();
  });

  /**
   * TEST: Win detection with all 4 reels matching (maximum win)
   *
   * WHY: When all 4 reels have the same symbol in a position,
   * it should count as a stronger win (4x multiplier vs 3x).
   * This tests the maximum possible win scenario.
   *
   * EXPECTED BEHAVIOUR:
   * 1. All 4 reels return same symbol at a position
   * 2. Win detected with reelCount = 4
   * 3. Win effects triggered (sound + animation)
   */
  it('should detect wins with all 4 reels matching', () => {
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as {
      reels: MockReel[];
      spin: () => void;
    };

    // All reels return "symbol3" at position 2
    slotMachine.reels.forEach((reel) => {
      reel.getSymbolAt.mockImplementation((pos: number) => {
        if (pos === 2) return 'symbol3'; // All 4 reels match
        return `symbol${(pos % 5) + 1}`;
      });
    });

    mockPlaySound.mockClear();

    slotMachine.spin();
    jest.runAllTimers();

    // Win sound should play
    expect(mockPlaySound).toHaveBeenCalledWith('win');

    jest.useRealTimers();
  });

  /**
   * TEST: Multiple winning lines detection
   *
   * WHY: A single spin can have multiple winning paylines
   * (e.g., position 0 and position 3 both have 3+ matches).
   * The game should detect all wins.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Configure 2 different winning lines
   * 2. Both wins detected
   * 3. Win effects triggered once (not multiple times)
   * 4. Console logs show multiple winning lines
   */
  it('should detect multiple winning lines', () => {
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as {
      reels: MockReel[];
      spin: () => void;
    };

    // Create 2 winning lines:
    // - Position 0: symbol1 across all reels
    // - Position 3: symbol4 across all reels
    slotMachine.reels.forEach((reel) => {
      reel.getSymbolAt.mockImplementation((pos: number) => {
        if (pos === 0) return 'symbol1'; // Win line 1
        if (pos === 3) return 'symbol4'; // Win line 2
        return `symbol${(pos % 5) + 1}`;
      });
    });

    mockPlaySound.mockClear();

    slotMachine.spin();
    jest.runAllTimers();

    // Win sound plays (spin plays "Reel spin", then win detection plays "win")
    expect(mockPlaySound).toHaveBeenCalledWith('win');
    // Verify win sound was called (it's called along with "Reel spin" from spin())
    const winCalls = mockPlaySound.mock.calls.filter((call: unknown[]) => call[0] === 'win');
    expect(winCalls.length).toBe(1); // Win sound only called once despite multiple lines

    jest.useRealTimers();
  });

  /**
   * TEST: Reel spin sound stops after spin completes
   *
   * WHY: The reel spin sound should stop when the spin completes to prevent
   * the sound from continuing to play after the reels have stopped. This ensures
   * audio-visual sync and prevents overlapping sound effects.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Spin triggered
   * 2. "Reel spin" sound plays
   * 3. After all timers complete (spin stops)
   * 4. sound.stop('Reel spin') is called
   */
  it('should stop reel spin sound when spin completes', () => {
    jest.useFakeTimers();
    const app = new MockApplication() as unknown as import('pixi.js').Application;
    const slotMachine = new SlotMachine(app) as unknown as {
      reels: MockReel[];
      spin: () => void;
    };

    // Configure reels with no wins
    slotMachine.reels.forEach((reel, reelIndex) => {
      reel.getSymbolAt.mockImplementation((pos: number) => {
        return `symbol${(reelIndex + pos) % 5 + 1}`;
      });
    });

    mockStopSound.mockClear();

    slotMachine.spin();
    jest.runAllTimers();

    // Verify stop was called for 'Reel spin'
    expect(mockStopSound).toHaveBeenCalledWith('Reel spin');

    jest.useRealTimers();
  });

});
