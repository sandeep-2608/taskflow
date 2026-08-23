export default {
  testEnvironment: "node",
  transform: {},
  // Load DB cleanup + helpers before tests
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],
};
