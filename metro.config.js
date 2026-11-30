const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web build ships a .wasm file; Metro must treat it as an asset.
config.resolver.assetExts.push('wasm');

module.exports = config;
