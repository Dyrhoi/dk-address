import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Keep Bun's own fetch primitives; happy-dom's would replace them for every test file.
const { fetch, Request, Response, Headers, AbortController, AbortSignal } = globalThis;

GlobalRegistrator.register();

Object.assign(globalThis, { fetch, Request, Response, Headers, AbortController, AbortSignal });
