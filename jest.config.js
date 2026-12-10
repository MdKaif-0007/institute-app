module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.jsx?$': '<rootDir>/jest.transform.js',
  },
  transformIgnorePatterns: ['/node_modules/'],
};
