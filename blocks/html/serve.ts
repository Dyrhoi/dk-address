// The demo's dev server. Bun's hot reloading turns the text import of address-field.html into
// `undefined` once that file changes, so this reloads the whole page instead.
import index from "./index.html";

const server = Bun.serve({
  port: 3103,
  routes: { "/": index },
  development: { hmr: false },
});

console.log(`Plain HTML block demo at ${server.url}`);
