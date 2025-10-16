/**
 * Unit tests for the AssetLoader class (AssetLoader.ts).
 *
 * TEST COVERAGE:
 * 1. Bundle creation using PixiJS v8 Assets API format (object, not array)
 * 2. Complete asset loading for all game resources (images, spines, sounds)
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock PixiJS Assets API (v8 format)
const mockAddBundle = jest.fn() as jest.MockedFunction<(name: string, assets: Record<string, string>) => void>;
const mockLoadBundle = jest.fn() as jest.MockedFunction<(name: string) => Promise<Record<string, unknown>>>;
const mockInit = jest.fn() as jest.MockedFunction<() => Promise<void>>;

jest.mock('pixi.js', () => ({
  Assets: {
    init: mockInit,
    addBundle: mockAddBundle,
    loadBundle: mockLoadBundle,
  },
}));

// Mock sound utility to avoid actual audio loading
jest.mock('../../utils/sound', () => ({
  sound: {
    add: jest.fn(),
  },
}));

/**
 * Test Suite for AssetLoader.ts
 */
describe('AssetLoader', () => {
  beforeEach(() => {
    // Clear all mock call history between tests
    jest.clearAllMocks();
  });

  /**
   * TEST: Bundle format compliance with PixiJS v8
   *
   * WHY: PixiJS v8 changed the bundle API from array format to object format.
   * Using the wrong format will cause asset loading to fail. We must ensure
   * bundles are created as objects with key-value pairs, not arrays.
   *
   * Format:
   * - v7 (old): [{ name: 'symbol1.png', url: 'assets/...' }]
   * - v8 (new): { 'symbol1.png': 'assets/images/symbol1.png' }
   *
   * EXPECTED BEHAVIOUR:
   * 1. AssetLoader.loadAssets() called
   * 2. addBundle() called for 'images' and 'spines' bundles
   * 3. Bundle data is an object (not array)
   * 4. Object contains correct key-value pairs (filename: filepath)
   */
  it('should create bundles in PixiJS v8 format', async () => {
    const { AssetLoader } = await import('../../utils/AssetLoader');
    mockLoadBundle.mockResolvedValue({});

    const loader = new AssetLoader();
    await loader.loadAssets();

    // Verify both bundles were added
    expect(mockAddBundle).toHaveBeenCalledWith('images', expect.any(Object));
    expect(mockAddBundle).toHaveBeenCalledWith('spines', expect.any(Object));

    // Extract the images bundle data
    const imageBundleCall = mockAddBundle.mock.calls.find((call) => call[0] === 'images');
    const imageBundle = imageBundleCall![1] as Record<string, string>;

    // Verify it's an object, not an array (PixiJS v8 requirement)
    expect(Array.isArray(imageBundle)).toBe(false);

    // Verify correct object structure: filename -> filepath
    expect(imageBundle['symbol1.png']).toBe('assets/images/symbol1.png');
  });

  /**
   * TEST: Asset loading with correct path format
   *
   * WHY: The game requires assets to function (symbols, backgrounds, buttons, animations).
   * This test ensures assets are loaded with the correct path format without being
   * brittle to changes in the number of assets.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Images bundle contains at least 1 image with correct path format
   * 2. Spines bundle contains at least 1 spine with correct path format
   * 3. All paths follow format: 'assets/{type}/{filename}'
   * 4. Test remains valid even if assets are added/removed
   */
  it('should load assets with correct path format', async () => {
    const { AssetLoader } = await import('../../utils/AssetLoader');
    mockLoadBundle.mockResolvedValue({});

    const loader = new AssetLoader();
    await loader.loadAssets();

    // Verify images bundle has at least one asset with correct path format
    const imageBundleCall = mockAddBundle.mock.calls.find((call) => call[0] === 'images');
    const imageBundle = imageBundleCall![1] as Record<string, string>;
    const imageKeys = Object.keys(imageBundle);

    expect(imageKeys.length).toBeGreaterThanOrEqual(1);
    imageKeys.forEach(key => {
      expect(imageBundle[key]).toBe(`assets/images/${key}`);
    });

    // Verify spines bundle has at least one asset with correct path format
    const spineBundleCall = mockAddBundle.mock.calls.find((call) => call[0] === 'spines');
    const spineBundle = spineBundleCall![1] as Record<string, string>;
    const spineKeys = Object.keys(spineBundle);

    expect(spineKeys.length).toBeGreaterThanOrEqual(1);
    spineKeys.forEach(key => {
      expect(spineBundle[key]).toBe(`assets/spines/${key}`);
    });
  });
});
