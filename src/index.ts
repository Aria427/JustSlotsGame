import { Game } from './Game';

window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    // Call initialize() instead of init() - renamed to better reflect that this is the
    // main entry point that handles both PixiJS app initialization and asset loading
    game.initialize().catch(error => {
        console.error('Failed to initialize game:', error);
    });

    console.log('Slots Game started ✨');
});
