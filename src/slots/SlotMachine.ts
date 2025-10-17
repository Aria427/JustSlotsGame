import * as PIXI from 'pixi.js';
import 'pixi-spine';
import { Reel } from './Reel';
import { sound } from '../utils/sound';
import { AssetLoader } from '../utils/AssetLoader';
import { Spine } from 'pixi-spine';

const REEL_COUNT = 4;
const SYMBOLS_PER_REEL = 6;
const SYMBOL_SIZE = 150;
const REEL_HEIGHT = SYMBOL_SIZE;
const REEL_SPACING = 10;

export class SlotMachine {
    public container: PIXI.Container;
    private reels: Reel[];
    private app: PIXI.Application;
    private isSpinning: boolean = false;
    private spinButton: PIXI.Sprite | null = null;
    private frameSpine: Spine | null = null;
    private winAnimation: Spine | null = null;

    constructor(app: PIXI.Application) {
        this.app = app;
        this.container = new PIXI.Container();
        this.reels = [];

        // Center the slot machine
        this.container.x = this.app.screen.width / 2 - ((SYMBOL_SIZE * SYMBOLS_PER_REEL) / 2);
        this.container.y = this.app.screen.height / 2 - ((REEL_HEIGHT * REEL_COUNT + REEL_SPACING * (REEL_COUNT - 1)) / 2);

        this.createBackground();

        this.createReels();

        this.initSpineAnimations();
    }

    private createBackground(): void {
        try {
            const background = new PIXI.Graphics();
            background.beginFill(0x000000, 0.5);
            background.drawRect(
                -20,
                -20,
                SYMBOL_SIZE * SYMBOLS_PER_REEL + 40, // Width now based on symbols per reel
                REEL_HEIGHT * REEL_COUNT + REEL_SPACING * (REEL_COUNT - 1) + 40 // Height based on reel count
            );
            background.endFill();
            this.container.addChild(background);
        } catch (error) {
            console.error('Error creating background:', error);
        }
    }

    private createReels(): void {
        // Create each reel
        for (let i = 0; i < REEL_COUNT; i++) {
            const reel = new Reel(SYMBOLS_PER_REEL, SYMBOL_SIZE);
            reel.container.y = i * (REEL_HEIGHT + REEL_SPACING);

            // Create a mask to clip symbols that move outside the visible reel area
            // This prevents symbols from appearing beyond the reel boundaries during spinning
            const mask = new PIXI.Graphics();
            mask.beginFill(0xffffff);
            mask.drawRect(0, 0, SYMBOL_SIZE * SYMBOLS_PER_REEL, REEL_HEIGHT);
            mask.endFill();
            mask.y = reel.container.y;

            this.container.addChild(mask);
            reel.container.mask = mask;

            this.container.addChild(reel.container);
            this.reels.push(reel);
        }
    }

    public update(delta: number): void {
        // Update each reel
        for (const reel of this.reels) {
            reel.update(delta);
        }
    }

    public spin(): void {
        if (this.isSpinning) return;

        this.isSpinning = true;

        // Play spin sound
        sound.play('Reel spin');

        // Disable spin button
        if (this.spinButton) {
            this.spinButton.texture = AssetLoader.getTexture('button_spin_disabled.png');
            this.spinButton.interactive = false;
        }

        for (let i = 0; i < this.reels.length; i++) {
            setTimeout(() => {
                this.reels[i].startSpin();
            }, i * 200);
        }

        // Stop all reels after a delay
        setTimeout(() => {
            this.stopSpin();
        }, 500 + (this.reels.length - 1) * 200);

    }

    private stopSpin(): void {
        for (let i = 0; i < this.reels.length; i++) {
            setTimeout(() => {
                this.reels[i].stopSpin();

                // If this is the last reel, check for wins and enable spin button
                if (i === this.reels.length - 1) {
                    setTimeout(() => {
                        this.checkWin();
                        this.isSpinning = false;
                        sound.stop('Reel spin');

                        if (this.spinButton) {
                            this.spinButton.texture = AssetLoader.getTexture('button_spin.png');
                            this.spinButton.interactive = true;
                        }
                    }, 500);
                }
            }, i * 400);
        }
    }

    private checkWin(): void {
        /**
         * Check for winning combinations by examining symbol alignment across reels.
         *
         * Win logic:
         * - Check each of the horizontal positions (columns) across all reels
         * - A win occurs when at least 3 consecutive reels have the same symbol in the same column
         * - Multiple wins on different paylines are possible in a single spin
         *
         * Previously used random 30% chance - now checks actual symbol matches.
         */
        const winningLines: Array<{ position: number; symbol: string; reelCount: number }> = [];

        // Check each horizontal position (column) for matching symbols across reels
        for (let position = 0; position < SYMBOLS_PER_REEL; position++) {
            const symbolsInLine: string[] = [];

            // Collect symbols from all reels at this position
            for (const reel of this.reels) {
                const symbol = reel.getSymbolAt(position);
                if (symbol) {
                    symbolsInLine.push(symbol);
                }
            }

            // Check for matching symbols from left to right
            if (symbolsInLine.length === REEL_COUNT) {
                const firstSymbol = symbolsInLine[0];
                let consecutiveMatches = 1;

                // Count consecutive matches starting from the first reel
                for (let i = 1; i < symbolsInLine.length; i++) {
                    if (symbolsInLine[i] === firstSymbol) {
                        consecutiveMatches++;
                    } else {
                        break; // Stop counting on first non-match
                    }
                }

                // Win condition: at least 3 consecutive matching symbols
                if (consecutiveMatches >= 3) {
                    winningLines.push({
                        position,
                        symbol: firstSymbol,
                        reelCount: consecutiveMatches
                    });
                }
            }
        }

        // If there are any winning lines, trigger win effects
        if (winningLines.length > 0) {
            sound.play('win');

            // Log winning information
            console.log('Winner!');
            console.log(`${winningLines.length} winning line(s):`);
            winningLines.forEach((win) => {
                console.log(`  Position ${win.position}: ${win.reelCount}x ${win.symbol}`);
            });

            if (this.winAnimation) {
                // RESOLVED - TODO: Play the win animation found in "big-boom-h" spine

                // Check if the animation exists in the skeleton data
                const availableAnimations = this.winAnimation.skeleton.data.animations;

                // Try to find a suitable animation (common names: 'animation', 'idle', 'play', 'win', etc.)
                let animationToPlay = null;

                if (availableAnimations.length > 0) {
                    // Look for common animation names
                    const commonNames = ['animation', 'win', 'play', 'idle', 'loop'];
                    for (const name of commonNames) {
                        if (availableAnimations.some((anim: any) => anim.name === name)) {
                            animationToPlay = name;
                            break;
                        }
                    }

                    // If no common name found, use the first available animation
                    if (!animationToPlay && availableAnimations.length > 0) {
                        animationToPlay = availableAnimations[0].name;
                    }
                }

                if (animationToPlay) {
                    this.winAnimation.visible = true;
                    this.winAnimation.state.setAnimation(0, animationToPlay, false);

                    // Hide the animation when it completes
                    this.winAnimation.state.addListener({
                        complete: () => {
                            if (this.winAnimation) {
                                this.winAnimation.visible = false;
                            }
                        }
                    });
                } else {
                    // No animations available - log warning
                    console.warn('No animations found in big-boom-h spine');
                }
            }
        } else {
            console.log('No win this time');
        }
    }

    public setSpinButton(button: PIXI.Sprite): void {
        this.spinButton = button;
    }

    private initSpineAnimations(): void {
        try {
            const frameSpineData = AssetLoader.getSpine('base-feature-frame.json');
            if (frameSpineData) {
                this.frameSpine = new Spine(frameSpineData.spineData);

                this.frameSpine.y = (REEL_HEIGHT * REEL_COUNT + REEL_SPACING * (REEL_COUNT - 1)) / 2;
                this.frameSpine.x = (SYMBOL_SIZE * SYMBOLS_PER_REEL) / 2;

                if (this.frameSpine.state.hasAnimation('idle')) {
                    this.frameSpine.state.setAnimation(0, 'idle', true);
                }

                this.container.addChild(this.frameSpine as any);
            }

            const winSpineData = AssetLoader.getSpine('big-boom-h.json');
            if (winSpineData) {
                this.winAnimation = new Spine(winSpineData.spineData);

                this.winAnimation.x = (REEL_HEIGHT * REEL_COUNT + REEL_SPACING * (REEL_COUNT - 1)) / 2;
                this.winAnimation.y = (SYMBOL_SIZE * SYMBOLS_PER_REEL) / 2;

                this.winAnimation.visible = false;

                this.container.addChild(this.winAnimation as any);
            }
        } catch (error) {
            console.error('Error initializing spine animations:', error);
        }
    }
}
