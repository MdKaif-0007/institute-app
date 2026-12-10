const path = require('path');

module.exports = function (api) {
  api.cache(true);
  const expoDir = path.dirname(require.resolve('expo/package.json'));
  const babelPresetExpo = require.resolve('babel-preset-expo', {
    paths: [expoDir, __dirname],
  });

  return {
    presets: [
      [babelPresetExpo, { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
