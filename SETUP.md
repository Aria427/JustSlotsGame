# Setup Instructions

This document provides the necessary setup instructions to run and test the slots game project.

## Prerequisites

- **Node.js** v18 or higher (tested with v22.20.0)
- **npm** v8 or higher (tested with v10.9.3)

## Installation

1. Clone or extract the project to your local machine

2. Install dependencies:

   ```bash
   npm install
   ```

## Running the Project

### Development Server

Start the development server with hot reload:

```bash
npm run start
```

This will:

- Start webpack-dev-server on `http://localhost:9000`
- Automatically open the game in your default browser
- Enable hot module replacement for live updates

### Production Build

Create an optimized production build:

```bash
npm run build
```

The compiled output will be generated in the `dist/` directory.

## Testing

### Run All Tests

Execute the full test suite:

```bash
npm test
```

### Watch Mode

Run tests in watch mode for active development:

```bash
npm run test:watch
```

### Coverage Report

Generate a test coverage report:

```bash
npm run test:coverage
```

Coverage reports will be output to the console and saved in the `coverage/` directory.

## Code Quality

### Linting

Check TypeScript code for linting errors:

```bash
npm run lint
```

The project uses ESLint with TypeScript parser and follows recommended TypeScript conventions.

## Project Structure

```text
slots-game/
├── src/                  # TypeScript source files
│   ├── Game.ts          # Main game class
│   ├── index.ts         # Entry point
│   ├── slots/           # Slot machine and reel logic
│   ├── ui/              # UI components (spin button)
│   ├── utils/           # Utility modules (AssetLoader, sound)
│   ├── assets/          # Game assets
│   │   ├── images/      # Symbol textures
│   │   ├── spines/      # Spine animations
│   │   └── sounds/      # Audio files
│   └── __tests__/       # Unit tests
├── dist/                # Compiled output (generated)
├── public/              # Static files
└── package.json         # Dependencies and scripts
```

## Technologies Used

- **PixiJS v7.4.3** - 2D rendering engine
- **pixi-spine v4.0.6** - Spine animation support
- **Howler.js v2.2.4** - Audio playback
- **TypeScript v5.5.3** - Type-safe JavaScript
- **Webpack v5** - Module bundler
- **Jest v30** - Testing framework

## Troubleshooting

### Port Already in Use

If port 9000 is already occupied, the dev server will fail to start. Stop any other processes using that port or modify the port in `webpack.config.js`.

### Missing Assets

Ensure all asset files are present in the `src/assets/` directory. The game requires:

- Symbol images (symbol1.png through symbol5.png)
- Spine animations (base-feature-frame.json, big-boom-h.json)
- Sound files (Reel spin.webm, win.webm, Spin button.webm)

### Build Warnings

Large bundle size warnings have been intentionally configured to higher thresholds (2MB entrypoint, 1MB per asset) because games require larger asset bundles than typical web applications.

## Additional Notes

- The project uses strict TypeScript mode for enhanced type safety
- All source code follows ESLint rules defined in `.eslintrc.json`
- Tests are configured to run in a JSDOM environment to simulate browser APIs
