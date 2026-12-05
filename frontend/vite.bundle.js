// Shared settings of the production builds: one self-contained ES module per
// bundle with Lit bundled in. The output is committed, and CI rebuilds it and
// compares, so nothing here may depend on the machine, the time or the
// environment.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The bundles redistribute Lit, whose BSD licence has to travel with them. The
// minifier drops Lit's own comments, so the full text is put in front.
const litLicense = readFileSync(
  new URL("node_modules/lit/LICENSE", import.meta.url),
  "utf8",
)
  .replace(/\r\n/g, "\n")
  .trim();

/**
 * @param {string} label e.g. "panel", named in the banner
 * @param {string} entry source file, relative to frontend/
 * @param {string} fileName output file in custom_components/wine_inventory/frontend/
 */
export function bundleConfig(label, entry, fileName) {
  const banner = `/*!
 * Wine Inventory ${label} (MIT). Generated from frontend/ - do not edit by hand.
 *
 * Includes Lit (https://lit.dev):
 *
${litLicense.replace(/^/gm, " * ").replace(/ +$/gm, "")}
 */`;

  return {
    publicDir: false,
    build: {
      outDir: fileURLToPath(
        new URL("../custom_components/wine_inventory/frontend", import.meta.url),
      ),
      // Panel and card share the folder; neither build may delete the other.
      emptyOutDir: false,
      sourcemap: false,
      target: "es2022",
      minify: "oxc",
      modulePreload: false,
      reportCompressedSize: false,
      rolldownOptions: {
        input: fileURLToPath(new URL(entry, import.meta.url)),
        output: {
          format: "es",
          entryFileNames: fileName,
          codeSplitting: false,
          // Added after minifying, so that it is not removed again.
          postBanner: banner,
        },
      },
    },
  };
}
