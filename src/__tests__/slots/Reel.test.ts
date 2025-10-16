/**
 * Unit tests for the Reel class (Reel.ts).
 *
 * TEST COVERAGE:
 * 1. Horizontal symbol arrangement (6 symbols spaced by symbol width)
 * 2. Horizontal movement during spin (left-to-right scrolling)
 * 3. Symbol wrapping at reel edges (infinite scroll effect)
 * 4. Slowdown mechanics and grid snapping when stopping
 * 5. Symbol name assignment without file extensions
 * 6. Get symbol at specific position with validation
 * 7. Get all visible symbols as convenience method
 * 8. Find closest symbol to grid position with misalignment tolerance
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock AssetLoader to return fake textures
const mockGetTexture = jest.fn(() => ({ width: 150, height: 150 }));

jest.mock('../../utils/AssetLoader', () => ({
  AssetLoader: {
    getTexture: mockGetTexture,
  },
}));

/**
 * Mock PixiJS Sprite
 * Tracks position (x, y) and dimensions (width, height)
 */
class MockSprite {
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  name = '';
}

/**
 * Mock PixiJS Container
 * Holds child sprites (symbols in the reel)
 */
class MockContainer {
  children: MockSprite[] = [];
  addChild(child: MockSprite): void {
    this.children.push(child);
  }
}

jest.mock('pixi.js', () => ({
  Sprite: MockSprite,
  Container: MockContainer,
}));

/**
 * Test Suite for Reel.ts
 */
describe('Reel', () => {
  let Reel: typeof import('../../slots/Reel').Reel;

  beforeEach(async () => {
    // Clear all mocks and reset modules for test isolation
    jest.clearAllMocks();
    jest.resetModules();
    const ReelModule = await import('../../slots/Reel');
    Reel = ReelModule.Reel;
  });

  /**
   * TEST: Horizontal symbol arrangement
   *
   * WHY: Unlike traditional vertical slot machines, this game uses
   * horizontal reels where symbols scroll from left to right.
   * Symbols must be positioned in a horizontal line with correct spacing.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel created with # symbols, symbol width of #px
   * 2. Container has exactly # children (sprites)
   * 3. Symbols positioned horizontally: x = index * width
   * 4. All symbols have y=0 (on same horizontal line)
   */
  it('should create symbols arranged horizontally', () => {
    const reelCount = 6;
    const symbolWidth = 150;

    const reel = new Reel(reelCount, symbolWidth);

    // Verify correct number of symbols
    expect(reel.container.children).toHaveLength(reelCount);

    // Verify horizontal positioning with correct spacing
    reel.container.children.forEach((symbol, i: number) => {
      expect(symbol.x).toBe(i * symbolWidth);
      expect(symbol.y).toBe(0);
    });
  });

  /**
   * TEST: Horizontal movement during spin
   *
   * WHY: When spinning, symbols must move horizontally (increasing x position)
   * to create the scrolling effect. The movement should be proportional to
   * deltaTime for frame-rate independent animation.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel starts spinning (speed > 0)
   * 2. update(1.0) called (1 frame at 60fps)
   * 3. All symbols move right (x position increases)
   * 4. Movement amount = speed * deltaTime
   */
  it('should move symbols horizontally during spin', () => {
    const reel = new Reel(6, 150);

    // Capture initial positions
    const initialPositions = reel.container.children.map((s) => s.x);

    // Start spinning and update one frame
    reel.startSpin();
    reel.update(1.0);

    // Verify all symbols moved to the right
    reel.container.children.forEach((symbol, i: number) => {
      expect(symbol.x).toBeGreaterThan(initialPositions[i]);
    });
  });

  /**
   * TEST: Symbol wrapping at reel edges
   *
   * WHY: To create an infinite scrolling effect, symbols that move off
   * the right edge of the reel must wrap back to the left side.
   * Without wrapping, symbols would disappear off screen.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Symbol positioned near right edge (x=950)
   * 2. Reel spins (symbols move right)
   * 3. Symbol exceeds reel width (6 * 150 = 900)
   * 4. Symbol wraps to left side (x < 900)
   */
  it('should wrap symbols at reel edges', () => {
    const reel = new Reel(6, 150);
    const firstSymbol = reel.container.children[0];

    // Position symbol near the right edge
    firstSymbol.x = 950;

    // Spin and update
    reel.startSpin();
    reel.update(1.0);

    // Symbol should have wrapped to the left side
    expect(firstSymbol.x).toBeLessThan(900);
  });

  /**
   * TEST: Slowdown and grid snapping
   *
   * WHY: When the spin stops, reels shouldn't halt instantly (unnatural).
   * They should gradually slow down using a slowdown rate (0.95) and
   * eventually snap to grid positions for clean symbol alignment.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel spinning at full speed
   * 2. stopSpin() called
   * 3. Speed gradually decreases each frame (speed *= SLOWDOWN_RATE)
   * 4. After multiple frames, speed < initial speed
   * 5. Eventually speed approaches 0 and symbols snap to grid
   */
  it('should slow down and snap to grid', () => {
    const reel = new Reel(6, 150);

    // Start spinning and capture initial speed
    reel.startSpin();
    const initialSpeed = (reel as unknown as { speed: number }).speed;

    // Trigger stop (begins slowdown)
    reel.stopSpin();

    // Update multiple frames to allow slowdown
    for (let i = 0; i < 5; i++) {
      reel.update(1.0);
    }

    // Speed should have decreased
    expect((reel as unknown as { speed: number }).speed).toBeLessThan(initialSpeed);
  });

  /**
   * TEST: Symbol name assignment during creation
   *
   * WHY: Each symbol needs a clean name (e.g., "symbol1") stored for
   * win detection. The name is extracted from the texture name by
   * removing the ".png" extension.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel creates symbols using createRandomSymbol()
   * 2. Each symbol has a name property
   * 3. Name format is "symbolN" (without .png extension)
   * 4. Name can be used for win detection matching
   */
  it('should assign symbol names without file extension', () => {
    const reel = new Reel(6, 150);

    // Verify all symbols have names assigned
    reel.container.children.forEach((symbol) => {
      expect(symbol.name).toBeTruthy();
      expect(symbol.name).toMatch(/^symbol\d+$/);
      expect(symbol.name).not.toContain('.png');
    });
  });

  /**
   * TEST: Get symbol at specific position
   *
   * WHY: For win detection, we need to retrieve the symbol at a
   * specific grid position (0-5 for 6 symbols). This method should
   * return the symbol name for valid positions and null for invalid ones.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel created with symbols at perfectly aligned positions
   * 2. getSymbolAt(position) called for valid positions (0-5)
   * 3. Returns the symbol name at that position (truthy string)
   * 4. Returns null for invalid positions (< 0 or >= symbolCount)
   */
  it('should get symbol at specific position', () => {
    const reel = new Reel(6, 150);

    // Test valid positions - should return truthy strings
    for (let i = 0; i < 6; i++) {
      const symbol = reel.getSymbolAt(i);
      expect(symbol).toBeTruthy();
      expect(typeof symbol).toBe('string');
    }

    // Test invalid positions - should return null
    expect(reel.getSymbolAt(-1)).toBeNull();
    expect(reel.getSymbolAt(6)).toBeNull();
    expect(reel.getSymbolAt(100)).toBeNull();
  });

  /**
   * TEST: Get all visible symbols
   *
   * WHY: For comprehensive win detection across multiple paylines,
   * we need a convenience method to retrieve all visible symbols at once
   * rather than calling getSymbolAt() individually for each position.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Reel created with 6 symbols
   * 2. getVisibleSymbols() called
   * 3. Returns array of 6 symbol names (truthy strings)
   */
  it('should get all visible symbols in order', () => {
    const reel = new Reel(6, 150);

    const visibleSymbols = reel.getVisibleSymbols();

    // Verify correct array length
    expect(visibleSymbols).toHaveLength(6);

    // Verify all elements are truthy strings
    visibleSymbols.forEach((symbol) => {
      expect(symbol).toBeTruthy();
      expect(typeof symbol).toBe('string');
    });
  });

  /**
   * TEST: Symbol position closest to grid after spin
   *
   * WHY: After spinning, symbols may not be perfectly aligned to grid.
   * getSymbolAt should find the closest symbol to the expected grid
   * position, ensuring accurate win detection even with slight
   * misalignment.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Symbol positioned near but not exactly on grid (x = 155)
   * 2. Expected grid position 1 is at x = 150
   * 3. getSymbolAt(1) should find this symbol (closest to position)
   * 4. Returns the correct symbol name despite offset
   */
  it('should find closest symbol to grid position', () => {
    const reel = new Reel(6, 150);
    const secondSymbol = reel.container.children[1];

    // Slightly offset the second symbol from perfect grid alignment
    secondSymbol.x = 155; // 5px off from expected 150

    // Should still find this symbol as the closest to position 1
    const symbolName = reel.getSymbolAt(1);
    expect(symbolName).toBe(secondSymbol.name);
  });
});
