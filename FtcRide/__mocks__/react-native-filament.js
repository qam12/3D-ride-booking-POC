// Stands in for the native 3D engine: models never finish loading.
const React = require('react');

const context = {
  camera: {},
  choreographer: { start() {}, stop() {} },
  renderableManager: {},
  transformManager: {},
  view: {},
};

module.exports = {
  FilamentScene: ({ children }) => React.createElement('Scene', null, children),
  FilamentView: ({ children }) => React.createElement('View', null, children),
  EnvironmentalLight: () => null,
  Light: () => null,
  Skybox: () => null,
  useFilamentContext: () => context,
  useModel: () => ({ state: 'loading' }),
};
