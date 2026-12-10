const babel = require('@babel/core');

module.exports = {
  process(sourceText, sourcePath) {
    const result = babel.transformSync(sourceText, {
      filename: sourcePath,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
      babelrc: false,
      configFile: false,
    });
    return { code: result ? result.code : sourceText };
  },
};
