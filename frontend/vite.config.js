// Production build: one self-contained ES module with Lit bundled in.
// The output is committed, and CI rebuilds it and compares, so nothing here may
// depend on the machine, the time or the environment.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The bundle redistributes Lit, whose BSD licence has to travel with it. The
// minifier drops Lit's own comments, so the full text is put in front.
const litLicense = readFileSync(
  new URL("node_modules/lit/LICENSE", import.meta.url),
  "utf8",
)
  .replace(/\r\n/g, "\n")
  .trim();

const banner = `/*!
 * Wine Inventory panel (MIT). Generated from frontend/ - do not edit by hand.
 *
 * Includes Lit (https://lit.dev):
 *
${litLicense.replace(/^/gm, " * ").replace(/ +$/gm, "")}
 */`;

export default defineConfig({
  publicDir: false,
  build: {
    outDir: fileURLToPath(
      new URL("../custom_components/wine_inventory/frontend", import.meta.url),
    ),
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022",
    minify: "oxc",
    modulePreload: false,
    reportCompressedSize: false,
    rolldownOptions: {
      input: fileURLToPath(new URL("src/wine-inventory-panel.js", import.meta.url)),
      output: {
        format: "es",
        entryFileNames: "wine-inventory-panel.js",
        codeSplitting: false,
        // Added after minifying, so that it is not removed again.
        postBanner: banner,
      },
    },
  },
});
