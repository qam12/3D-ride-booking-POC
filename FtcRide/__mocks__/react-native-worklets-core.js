// Runs worklets on the test thread, because Jest has no native runtime.
const { useRef } = require('react');

const createSharedValue = value => ({ value, addListener: () => () => {} });

module.exports = {
  Worklets: { createSharedValue, createRunOnJS: callback => callback },
  useSharedValue: value => useRef(createSharedValue(value)).current,
};
