module.exports = {
  preset: 'react-native',
  // Jest cannot load binary models or images that only exist as @3x files.
  moduleNameMapper: { '\\.(glb|png)$': '<rootDir>/__mocks__/assetMock.js' },
};
