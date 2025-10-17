// RESOLVED - TODO: Implement sound player using the "howler" package

import { Howl, Howler } from 'howler';

/**
 * Sound manager using Howler.js for audio playback
 *
 * This class provides a centralized interface for managing game sounds.
 * It wraps the Howler.js library to provide:
 * - Sound preloading for instant playback
 * - Alias-based sound management (e.g., "Reel spin", "win", "Spin button")
 * - Error handling for missing or failed audio files
 * - Volume control at both individual and global levels
 */
class SoundManager {
    // Store sound instances in a Map for O(1) lookup by alias
    // Key: sound alias (e.g., "win"), Value: Howl instance
    private sounds: Map<string, Howl> = new Map();

    /**
     * Add a sound to the sound manager
     *
     * This method is called during asset loading (see AssetLoader.ts).
     * It creates a Howl instance for each sound file and stores it by alias.
     *
     * @param alias - Unique identifier for the sound 
     * @param url - Path to the sound file 
     */
    add(alias: string, url: string): void {
        // Check if sound already exists to prevent duplicate loading
        if (this.sounds.has(alias)) {
            console.warn(`Sound with alias "${alias}" already exists. Replacing...`);
        }

        // Create a new Howl instance for this sound
        const howl = new Howl({
            src: [url], // Array format allows fallback formats (e.g., [url + '.webm', url + '.mp3'])
            preload: true, // Load the audio file immediately for instant playback
            onloaderror: (id, error): void => {
                // Log errors if the sound file fails to load (e.g., 404, unsupported format)
                console.error(`Failed to load sound "${alias}" from ${url}:`, error);
            },
            onload: (): void => {
                // Confirm successful loading for debugging
                console.log(`Sound loaded: ${alias}`);
            }
        });

        // Store the Howl instance in the Map for later retrieval by alias
        this.sounds.set(alias, howl);
    }

    /**
     * Play a sound by its alias
     *
     * This is the main method called throughout the game to trigger sounds:
     *
     * @param alias - The identifier of the sound to play
     */
    play(alias: string): void {
        // Look up the Howl instance by alias
        const howl = this.sounds.get(alias);

        // Safety check: ensure the sound was added before trying to play it
        if (!howl) {
            console.warn(`Sound with alias "${alias}" not found. Did you forget to add it?`);
            return;
        }

        // Play the sound (Howler handles multiple simultaneous plays of the same sound)
        howl.play();
    }

    /**
     * Stop a playing sound
     *
     * Useful for stopping looping sounds or interrupting long audio clips.
     * Not currently used in the game, but provided for future features.
     *
     * @param alias - The identifier of the sound to stop
     */
    stop(alias: string): void {
        const howl = this.sounds.get(alias);

        if (howl) {
            // Stop all instances of this sound
            howl.stop();
        }
    }

    /**
     * Set global volume for all sounds
     *
     * This uses the Howler global object to control master volume.
     * The global volume affects all sound instances proportionally.
     * Useful for implementing a master volume slider in settings.
     *
     * @param volume - Volume level (0.0 to 1.0)
     */
    setGlobalVolume(volume: number): void {
        // Clamp volume between 0 and 1 to prevent invalid values
        // Howler.volume() is a getter/setter function, not a property
        Howler.volume(Math.max(0, Math.min(1, volume)));
    }
}

// Export a singleton instance for use throughout the application
// This ensures all parts of the game share the same sound manager
// Usage: import { sound } from './utils/sound'; then sound.play('win');
export const sound = new SoundManager();
