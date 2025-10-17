import * as PIXI from 'pixi.js';
import { sound } from './sound';
import type { ISkeletonData } from 'pixi-spine';

// Asset paths
const IMAGES_PATH = 'assets/images/';
const SPINES_PATH = 'assets/spines/';
const SOUNDS_PATH = 'assets/sounds/';

// Asset lists
const IMAGES = [
    'symbol1.png',
    'symbol2.png',
    'symbol3.png',
    'symbol4.png',
    'symbol5.png',
    'background.png',
    'button_spin.png',
    'button_spin_disabled.png',
];

const SPINES = [
    'big-boom-h.json',
    'base-feature-frame.json'
];

const SOUNDS = [
    'Reel spin.webm',
    'win.webm',
    'Spin button.webm',
];

interface SpineData {
    spineData: ISkeletonData;
}

const textureCache: Record<string, PIXI.Texture> = {};
const spineCache: Record<string, SpineData> = {};

export class AssetLoader {
    constructor() {
        PIXI.Assets.init({ basePath: '' });
    }

    public async loadAssets(): Promise<void> {
        try {
            // Create bundle objects for PixiJS Assets API
            // Bundles are Record<string, string> where key is the asset name and value is the full path

            const imageBundle: Record<string, string> = {};
            IMAGES.forEach(image => {
                // Map each image filename to its full path (e.g., 'symbol1.png' -> 'assets/images/symbol1.png')
                imageBundle[image] = IMAGES_PATH + image;
            });

            const spineBundle: Record<string, string> = {};
            SPINES.forEach(spine => {
                // Map each spine filename to its full path (e.g., 'base-feature-frame.json' -> 'assets/spines/base-feature-frame.json')
                spineBundle[spine] = SPINES_PATH + spine;
            });

            // Register bundles with PixiJS Assets system for efficient batch loading
            PIXI.Assets.addBundle('images', imageBundle);
            PIXI.Assets.addBundle('spines', spineBundle);

            const imageAssets = await PIXI.Assets.loadBundle('images');
            console.log('Images loaded successfully');

            for (const key in imageAssets) {
                if (Object.prototype.hasOwnProperty.call(imageAssets, key)) {
                    textureCache[key] = (imageAssets as Record<string, PIXI.Texture>)[key];
                }
            }

            try {
                const spineAssets = await PIXI.Assets.loadBundle('spines');
                console.log('Spine animations loaded successfully');

                for (const key in spineAssets) {
                    if (Object.prototype.hasOwnProperty.call(spineAssets, key)) {
                        spineCache[key] = (spineAssets as Record<string, SpineData>)[key];
                    }
                }
            } catch (error) {
                console.error('Error loading spine animations:', error);
            }

            await this.loadSounds();
            console.log('Assets loaded successfully');
        } catch (error) {
            console.error('Error loading assets:', error);
            throw error;
        }
    }

    private async loadSounds(): Promise<void> {
        try {
            SOUNDS.forEach(soundFile => {
                sound.add(soundFile.split('.')[0], SOUNDS_PATH + soundFile);
            });
        } catch (error) {
            console.error('Error loading sounds:', error);
            throw error;
        }
    }

    public static getTexture(name: string): PIXI.Texture {
        return textureCache[name];
    }

    public static getSpine(name: string): SpineData | undefined {
        return spineCache[name];
    }
}
