/** @type {import('ts-jest').JestConfigWithTsJest} **/
module.exports = {
  testEnvironment: "node",
  transform: {
    "^.+\\.tsx?$": ["ts-jest", {}],
  },
  // Measure coverage only for the API code, not the start-up scripts
  collectCoverageFrom: ["src/**/*.ts", "!src/server.ts", "!src/seedAdmin.ts"],
};