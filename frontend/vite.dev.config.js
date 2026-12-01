// Dev harness with an in-memory server. Not part of the bundle.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const BUILT = new URL(
  "../custom_components/wine_inventory/frontend/wine-inventory-panel.js",
  import.meta.url,
);

/** Serves the built bundle untouched, so the harness can test what ships. */
const serveBuiltBundle = {
  name: "serve-built-bundle",
  configureServer(server) {
    server.middlewares.use("/built/wine-inventory-panel.js", async (request, response) => {
      response.setHeader("Content-Type", "text/javascript");
      response.setHeader("Cache-Control", "no-store");
      response.end(await readFile(BUILT));
    });
  },
};

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  publicDir: false,
  plugins: [serveBuiltBundle],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    open: false,
  },
});
