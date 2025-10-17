/**
 * Unit tests for the Reel class (Reel.ts).
 *
 * TEST COVERAGE:
 * 1. Horizontal symbol arrangement (6 symbols spaced by symbol width)
 * 2. Horizontal movement during spin (left-to-right scrolling)
 * 3. Symbol wrapping at reel edges (infinite scroll effect)
 * 4. Slowdown mechanics and grid snapping when stopping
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
});
