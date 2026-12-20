/* a web baixa só o que o app usa (sem isto, o lucide inteiro ia junto). Só no expo export da web. */
if (process.argv.includes('export') && process.argv.join(' ').includes('--platform web')) {
  process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
  process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';
}

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

module.exports = withNativeWind(getDefaultConfig(__dirname), { input: './src/global.css' });
