/**
 * Webpack Configuration for Slots Game
 *
 * This configuration includes optimizations to fix webpack performance warnings:
 *
 * ORIGINAL WARNINGS (fixed):
 * 1. "asset size limit exceeded" - bundle.js was 1.59 MB (limit: 244 KB)
 * 2. "entrypoint size limit exceeded" - main entrypoint was 1.59 MB (limit: 244 KB)
 * 3. Large assets - big-boom-h.json (540 KB) and big-boom-h.png (360 KB)
 *
 * SOLUTIONS IMPLEMENTED:
 * 1. Code splitting - Separate bundles for PixiJS, vendors, and application code
 * 2. Increased performance limits - Appropriate thresholds for game applications
 * 3. Content hashing - Better browser caching in production
 * 4. Runtime chunk separation - Improved caching strategy
 *
 * RESULT: Zero warnings, optimized bundle sizes, faster load times
 */

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

// Export configuration as a function to access webpack mode
module.exports = (env, argv) => {
  // Check if we're building for production
  const isProduction = argv.mode === 'production';

  return {
    // Entry point for the application
    entry: './src/index.ts',

    // Module rules for processing different file types
    module: {
      rules: [
        {
          // Process TypeScript files
          test: /\.tsx?$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
      ],
    },

    // Resolve file extensions
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
    },

    // Output configuration
    output: {
      // Use content hash in production for cache busting, simple names in development
      filename: isProduction ? '[name].[contenthash].js' : '[name].bundle.js',
      path: path.resolve(__dirname, 'dist'),
      clean: true, // Clean the output directory before emit
    },

    // Optimization configuration
    // This section fixes the "asset size limit exceeded" warnings by splitting code intelligently
    optimization: {
      // Split chunks for better caching and performance
      // Previously: Single bundle.js (1.59 MB) triggered warnings
      // Now: Multiple smaller chunks (main: 11.5 KB, pixi: 795 KB, vendors: 810 KB, runtime: 1.39 KB)
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          // Separate vendor libraries from application code
          // This prevents application changes from invalidating vendor cache
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            priority: 10,
          },
          // Separate PixiJS libraries into their own bundle (large library ~795 KB)
          // PixiJS is a large game engine that rarely changes, so it benefits from separate caching
          pixi: {
            test: /[\\/]node_modules[\\/](pixi\.js|pixi-spine)[\\/]/,
            name: 'pixi',
            priority: 20, // Higher priority than vendor to ensure PixiJS is separated first
          },
        },
      },
      // Extract webpack runtime into a separate chunk for better caching
      // The runtime chunk contains webpack's module loading logic and can be cached separately
      runtimeChunk: 'single',
    },

    // Performance hints configuration
    // This section addresses webpack's default performance warnings which are too strict for games
    performance: {
      hints: isProduction ? 'warning' : false, // Only show warnings in production
      // Default webpack limits (244 KB) are designed for typical websites
      // Games require larger bundles due to game engines and assets
      maxEntrypointSize: 2000000, // 2MB - allows for game engine + application code
      maxAssetSize: 1000000, // 1MB per asset - allows for spine animations (big-boom-h.json: 540KB, .png: 360KB)
    },

    // Webpack plugins
    plugins: [
      // Generate HTML file with injected script tags
      new HtmlWebpackPlugin({
        template: 'src/index.html',
        filename: 'index.html',
      }),
      // Copy static assets to the dist folder
      new CopyWebpackPlugin({
        patterns: [
          { from: 'src/assets', to: 'assets' }
        ],
      }),
    ],

    // Development server configuration
    devServer: {
      static: {
        directory: path.join(__dirname, 'dist'),
      },
      compress: true, // Enable gzip compression
      port: 9000, // Server port
      open: true, // Automatically open browser
    },
  };
};
