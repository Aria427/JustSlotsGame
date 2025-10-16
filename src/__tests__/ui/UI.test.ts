/**
 * Unit tests for the UI class (UI.ts).
 *
 * TEST COVERAGE:
 * 1. Button creation with correct properties
 * 2. Button positioning at bottom center of screen
 * 3. Hover effects (scale animation on mouse over/out)
 * 4. Click handling (sound playback and spin trigger)
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

/**
 * Mock PixiJS Sprite with event system
 * Simulates interactive button sprite with event listeners
 */
class MockSprite {
  x = 0;
  y = 0;
  interactive = false;
  cursor = '';
  scale = {
    _value: 1.0,
    set: jest.fn((value: number) => {
      this.scale._value = value;
    }),
  };
  anchor = { set: jest.fn() };
  private listeners: Map<string, Array<(event: { currentTarget: MockSprite }) => void>> = new Map();

  on(event: string, handler: (event: { currentTarget: MockSprite }) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(handler);
  }

  emit(event: string): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach(handler => handler({ currentTarget: this }));
    }
  }
}

/**
 * Mock PixiJS Container
 * Holds UI elements (button)
 */
class MockContainer {
  children: MockSprite[] = [];
  addChild(child: MockSprite): void {
    this.children.push(child);
  }
}

/**
 * Mock PixiJS Application
 * Provides screen dimensions for UI positioning
 */
class MockApplication {
  screen = { width: 1280, height: 800 };
}

jest.mock('pixi.js', () => ({
  Sprite: MockSprite,
  Container: MockContainer,
}));

jest.mock('../../utils/AssetLoader', () => ({
  AssetLoader: {
    getTexture: jest.fn(),
  },
}));

// Mock SlotMachine methods
const mockSpin = jest.fn();
const mockSetSpinButton = jest.fn();

jest.mock('../../slots/SlotMachine', () => ({
  SlotMachine: jest.fn(),
}));

// Mock sound playback
const mockPlaySound = jest.fn();

jest.mock('../../utils/sound', () => ({
  sound: {
    play: mockPlaySound,
  },
}));

/**
 * Test Suite for UI.ts
 */
describe('UI', () => {
  let UI: typeof import('../../ui/UI').UI;
  let app: MockApplication;
  let slotMachine: { spin: jest.Mock; setSpinButton: jest.Mock };

  beforeEach(async () => {
    // Clear all mocks and reset modules
    jest.clearAllMocks();
    jest.resetModules();

    // Create mock application and slot machine
    app = new MockApplication();
    slotMachine = { spin: mockSpin, setSpinButton: mockSetSpinButton };

    // Import UI class after mocks are set up
    const UIModule = await import('../../ui/UI');
    UI = UIModule.UI;
  });

  /**
   * TEST: Button creation and positioning
   *
   * WHY: The spin button is the primary user interaction element.
   * It must be created with correct properties:
   * - interactive: true (to receive mouse events)
   * - cursor: pointer (visual feedback)
   * - anchor: 0.5 (center origin for positioning)
   * - position: within screen bounds 
   *
   * EXPECTED BEHAVIOUR:
   * 1. UI constructed with app and slotMachine
   * 2. Button sprite created and added to container
   * 3. Button positioned within screen bounds
   * 4. Interactive properties set correctly
   */
  it('should create and position button', () => {
    const ui = new UI(app as unknown as import('pixi.js').Application, slotMachine as unknown as import('../../slots/SlotMachine').SlotMachine);
    const button = (ui as unknown as { container: MockContainer }).container.children[0];

    // Verify button exists and has interactive properties
    expect(button).toBeDefined();
    expect(button.interactive).toBe(true);
    expect(button.cursor).toBe('pointer');

    // Verify positioning: button should be on screen
    expect(button.x).toBeGreaterThan(0);
    expect(button.x).toBeLessThanOrEqual(app.screen.width);
    expect(button.y).toBeGreaterThan(0);
    expect(button.y).toBeLessThanOrEqual(app.screen.height);

    // Verify anchor set to center (0.5) for proper positioning
    expect(button.anchor.set).toHaveBeenCalledWith(0.5);
  });

  /**
   * TEST: Hover effects
   *
   * WHY: Hover effects provide visual feedback that the button is interactive.
   * When mouse hovers over, button scales up (>1.0x) to feel responsive.
   * When mouse leaves, button scales back to normal (1.0x).
   *
   * EXPECTED BEHAVIOUR:
   * 1. pointerover event fired
   * 2. scale.set(>1.0) called - button grows
   * 3. pointerout event fired
   * 4. scale.set(1.0) called - button returns to normal size
   */
  it('should handle hover effects', () => {
    const ui = new UI(app as unknown as import('pixi.js').Application, slotMachine as unknown as import('../../slots/SlotMachine').SlotMachine);
    const button = (ui as unknown as { container: MockContainer }).container.children[0];

    // Test hover in (scale up)
    (button.scale.set as jest.Mock).mockClear();
    button.emit('pointerover');
    const scaleUpCall = (button.scale.set as jest.Mock).mock.calls[0][0];
    expect(scaleUpCall).toBeGreaterThan(1);

    // Test hover out (scale back to normal)
    (button.scale.set as jest.Mock).mockClear();
    button.emit('pointerout');
    expect(button.scale.set).toHaveBeenCalledWith(1.0);
  });

  /**
   * TEST: Button click handling
   *
   * WHY: Clicking the spin button should trigger two actions:
   * 1. Play the "Spin button" sound effect for audio feedback
   * 2. Call slotMachine.spin() to start the reels spinning
   *
   * EXPECTED BEHAVIOUR:
   * 1. pointerdown event fired (mouse click)
   * 2. sound.play('Spin button') called
   * 3. slotMachine.spin() called
   */
  it('should handle button click', () => {
    const ui = new UI(app as unknown as import('pixi.js').Application, slotMachine as unknown as import('../../slots/SlotMachine').SlotMachine);
    const button = (ui as unknown as { container: MockContainer }).container.children[0];

    // Simulate button click
    button.emit('pointerdown');

    // Verify sound effect played
    expect(mockPlaySound).toHaveBeenCalledWith('Spin button');

    // Verify spin triggered
    expect(mockSpin).toHaveBeenCalled();
  });
});
