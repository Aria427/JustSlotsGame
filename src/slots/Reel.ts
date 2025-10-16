import * as PIXI from 'pixi.js';
import { AssetLoader } from '../utils/AssetLoader';

const SYMBOL_TEXTURES = [
    'symbol1.png',
    'symbol2.png',
    'symbol3.png',
    'symbol4.png',
    'symbol5.png',
];

const SPIN_SPEED = 50; // Pixels per frame
const SLOWDOWN_RATE = 0.95; // Rate at which the reel slows down

export class Reel {
    public container: PIXI.Container;
    private symbols: PIXI.Sprite[];
    private symbolSize: number;
    private symbolCount: number;
    private speed: number = 0;
    private isSpinning: boolean = false;

    constructor(symbolCount: number, symbolSize: number) {
        this.container = new PIXI.Container();
        this.symbols = [];
        this.symbolSize = symbolSize;
        this.symbolCount = symbolCount;

        this.createSymbols();
    }

    private createSymbols(): void {
        /**
         * RESOLVED - TODO: Create symbols for the reel, arranged horizontally
         *
         * Creates symbolCount sprites positioned horizontally at symbolSize intervals.
         * Each symbol is placed at x = i * symbolSize, forming a horizontal row within the reel container.
         */
        for (let i = 0; i < this.symbolCount; i++) {
            const symbol = this.createRandomSymbol();
            symbol.x = i * this.symbolSize;
            symbol.y = 0;
            this.symbols.push(symbol);
            this.container.addChild(symbol);
        }
    }

    private createRandomSymbol(): PIXI.Sprite {
        /**
         * RESOLVED - TODO: Get a random symbol texture
         *
         * Randomly selects from the available symbol textures.
         * Uses Math.random() to ensure variety in the initial reel setup.
         */
        const randomIndex = Math.floor(Math.random() * SYMBOL_TEXTURES.length);
        const textureName = SYMBOL_TEXTURES[randomIndex]; // e.g., "symbol1.png"
        const texture = AssetLoader.getTexture(textureName);

        /**
         * RESOLVED - TODO: Create a sprite with the texture
         *
         * Sets explicit width/height to ensure consistent symbol sizing regardless of source image dimensions.
         */
        const sprite = new PIXI.Sprite(texture);
        sprite.width = this.symbolSize;
        sprite.height = this.symbolSize;

        /**
         * Store clean symbol name for win detection (e.g., "symbol1")
         * The symbol name is stored separately from the texture because:
         * - Avoids fragile texture cache ID parsing
         * - Faster lookups during win detection
         * - More maintainable code
         */
        sprite.name = textureName.replace('.png', '');

        return sprite;
    }

    public update(delta: number): void {
        if (!this.isSpinning && this.speed === 0) return;

        /**
         * RESOLVED - TODO: Move symbols horizontally (left to right)
         *
         * Moves all symbols continuously to the right at speed * delta.
         * Delta ensures frame-rate independent animation.
         *
         * When a symbol exceeds the reel width, it wraps to the left and gets a new random texture to create the illusion of infinite spinning.
         */
        for (const symbol of this.symbols) {
            symbol.x += this.speed * delta;

            // Wrap around when symbol goes off the right edge
            if (symbol.x > this.symbolCount * this.symbolSize) {
                symbol.x -= (this.symbolCount * this.symbolSize);
                // Randomize the symbol texture when it wraps around
                const randomIndex = Math.floor(Math.random() * SYMBOL_TEXTURES.length);
                symbol.texture = AssetLoader.getTexture(SYMBOL_TEXTURES[randomIndex]);
            }
        }

        // If we're stopping, slow down the reel
        if (!this.isSpinning && this.speed > 0) {
            this.speed *= SLOWDOWN_RATE;

            // If speed is very low, stop completely and snap to grid
            if (this.speed < 0.5) {
                this.speed = 0;
                this.snapToGrid();
            }
        }
    }

    private snapToGrid(): void {
        /**
         * RESOLVED - TODO: Snap symbols to horizontal grid positions
         *
         * Ensures symbols align perfectly to grid positions.
         * This is critical for visual polish - prevents symbols from stopping between positions.
         *
         * Math.round ensures symbols snap to the closest valid position, not just truncate.
         * Modulo wrapping ensures symbols that may have gone slightly beyond bounds are normalized back into valid positions.
         */
        for (const symbol of this.symbols) {
            // Find the nearest grid position
            const nearestGridX = Math.round(symbol.x / this.symbolSize) * this.symbolSize;
            symbol.x = nearestGridX;

            // Handle wrapping for edge cases
            if (symbol.x >= this.symbolCount * this.symbolSize) {
                symbol.x = symbol.x % (this.symbolCount * this.symbolSize);
            } else if (symbol.x < 0) {
                symbol.x = (this.symbolCount * this.symbolSize) + symbol.x;
            }
        }
    }

    public startSpin(): void {
        this.isSpinning = true;
        this.speed = SPIN_SPEED;
    }

    public stopSpin(): void {
        this.isSpinning = false;
        // The reel will gradually slow down in the update method
    }

    /**
     * Get the symbol name at a specific grid position (0-based index from left)
     * This is used for win detection after the reel has stopped spinning.
     */
    public getSymbolAt(position: number): string | null {
        // Validate position is within bounds 
        if (position < 0 || position >= this.symbolCount) {
            return null;
        }

        // Calculate expected x-coordinate for this grid position
        const targetX = position * this.symbolSize;

        // Find the symbol closest to this target position
        let closestSymbol: PIXI.Sprite | null = null;
        let closestDistance = Infinity;

        for (const symbol of this.symbols) {
            // Calculate how far this symbol is from the target position
            const distance = Math.abs(symbol.x - targetX);

            // Keep track of the symbol with the smallest distance
            if (distance < closestDistance) {
                closestDistance = distance;
                closestSymbol = symbol;
            }
        }

        // Return the symbol name (stored when symbol was created/wrapped)
        // Example return values: "symbol1", "symbol2", "symbol3", "symbol4", "symbol5"
        return closestSymbol ? closestSymbol.name : null;
    }

    /**
     * Get all visible symbol names in order from left to right
     */
    public getVisibleSymbols(): string[] {
        const symbols: string[] = [];
        for (let i = 0; i < this.symbolCount; i++) {
            const symbol = this.getSymbolAt(i);
            if (symbol) {
                symbols.push(symbol);
            }
        }
        return symbols;
    }
}
