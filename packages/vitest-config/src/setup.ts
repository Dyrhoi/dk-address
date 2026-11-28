// Runs in the browser before each test file.

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}

// ui-sdk's development warnings throw instead of logging, so a test fails on them.
globalThis.__UI_SDK_STRICT__ = true;

export {};
