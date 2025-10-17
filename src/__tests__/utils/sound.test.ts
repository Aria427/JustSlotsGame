/**
 * Unit tests for the sound utility module (sound.ts).
 *
 * TEST COVERAGE:
 * 1. add() creates Howl with correct configuration
 * 2. play() calls Howl.play for existing alias
 * 3. play() warns when alias is missing
 * 4. stop() calls Howl.stop for existing alias
 * 5. setGlobalVolume() clamps and sets Howler.volume
 * 6. add() warns when replacing existing alias
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

jest.mock('howler', () => {
  type HowlInstance = { play: jest.Mock; stop: jest.Mock; _opts: any };
  const Howl = jest.fn<(opts: any) => HowlInstance>((opts) => ({
    play: jest.fn(),
    stop: jest.fn(),
    _opts: opts,
  }));
  const Howler = { volume: jest.fn() };
  return { Howl, Howler };
});


/**
 * Test Suite for sound.ts
 */
describe('Sound Manager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  /**
   * TEST: add() creates Howl with correct configuration
   *
   * WHY: When registering a sound alias, the module must construct a Howl
   * with the expected options so playback and error handling work properly.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Howl is called once
   * 2. opts.src is an array with the provided path
   * 3. opts.preload is true
   * 4. opts.onload and opts.onloaderror are functions
   */
  it('add() should create a Howl with correct config', async () => {
    const { sound } = await import('../../utils/sound');
    const { Howl } = await import('howler');

    sound.add('win', 'assets/sounds/win.mp3');

    expect(Howl).toHaveBeenCalledTimes(1);
    const MockHowl = Howl as unknown as jest.MockedFunction<(opts: any) => any>;
    const callArg = MockHowl.mock.calls[0][0];
    expect(callArg.src).toEqual(['assets/sounds/win.mp3']);
    expect(callArg.preload).toBe(true);
    expect(typeof callArg.onload).toBe('function');
    expect(typeof callArg.onloaderror).toBe('function');
  });

  /**
   * TEST: play() calls Howl.play for existing alias
   *
   * WHY: Playing a known alias should trigger Howl.play on the created
   * Howl instance to start audio playback.
   *
   * EXPECTED BEHAVIOUR:
   * 1. After add('spin', ...), play('spin') calls instance.play once
   */
  it('play() should call Howl.play for existing alias', async () => {
    const { sound } = await import('../../utils/sound');
    const { Howl } = await import('howler');

    sound.add('spin', 'assets/sounds/spin.mp3');
    sound.play('spin');

    const MockHowl = Howl as unknown as jest.MockedFunction<(opts: any) => { play: jest.Mock; stop: jest.Mock; _opts: any }>;
    const instance = MockHowl.mock.results[0].value as { play: jest.Mock; stop: jest.Mock; _opts: any };
    expect(instance.play).toHaveBeenCalledTimes(1);
  });

  /**
   * TEST: play() warns when alias is missing
   *
   * WHY: Attempting to play an unknown alias should fail gracefully and
   * surface a helpful warning instead of throwing.
   *
   * EXPECTED BEHAVIOUR:
   * 1. console.warn is called once
   */
  it('play() should warn when alias is missing', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { sound } = await import('../../utils/sound');

    sound.play('missing');

    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });

  /**
   * TEST: stop() calls Howl.stop for existing alias
   *
   * WHY: Stopping a known alias should trigger Howl.stop on the created
   * Howl instance to stop audio playback.
   *
   * EXPECTED BEHAVIOUR:
   * 1. After add('bgm', ...), stop('bgm') calls instance.stop once
   */
  it('stop() should call Howl.stop for existing alias', async () => {
    const { sound } = await import('../../utils/sound');
    const { Howl } = await import('howler');

    sound.add('bgm', 'assets/sounds/bgm.mp3');
    sound.stop('bgm');

    const instance = (Howl as unknown as jest.Mock).mock.results[0].value as { play: jest.Mock; stop: jest.Mock; _opts: any };
    expect(instance.stop).toHaveBeenCalledTimes(1);
  });

  /**
   * TEST: setGlobalVolume() clamps and sets Howler.volume
   *
   * WHY: Volume inputs should be clamped to [0, 1] to prevent invalid
   * values from reaching Howler.
   *
   * EXPECTED BEHAVIOUR:
   * 1. setGlobalVolume(0.42) calls Howler.volume(0.42)
   * 2. setGlobalVolume(-0.5) calls Howler.volume(0)
   * 3. setGlobalVolume(1.5) calls Howler.volume(1)
   */
  it('setGlobalVolume() should set Howler.volume with clamped values', async () => {
    const { sound } = await import('../../utils/sound');
    const { Howler } = await import('howler');

    sound.setGlobalVolume(0.42);
    expect((Howler as any).volume).toHaveBeenCalledWith(0.42);

    jest.clearAllMocks();

    sound.setGlobalVolume(-0.5);
    expect((Howler as any).volume).toHaveBeenCalledWith(0);

    jest.clearAllMocks();

    sound.setGlobalVolume(1.5);
    expect((Howler as any).volume).toHaveBeenCalledWith(1);
  });

  /**
   * TEST: add() warns when replacing existing alias
   *
   * WHY: Adding the same alias twice should replace the previous Howl but
   * warn the developer to avoid accidental overwrites.
   *
   * EXPECTED BEHAVIOUR:
   * 1. Howl called twice for the same alias
   * 2. console.warn called once
   */
  it('add() should log a warning when replacing existing alias', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { sound } = await import('../../utils/sound');
    const { Howl } = await import('howler');

    sound.add('win', 'assets/sounds/win.mp3');
    sound.add('win', 'assets/sounds/win2.mp3');

    expect(Howl).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });
});
