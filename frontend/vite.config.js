// Production build of the panel. See vite.bundle.js.
import { defineConfig } from "vite";
import { bundleConfig } from "./vite.bundle.js";

export default defineConfig(
  bundleConfig("panel", "src/wine-inventory-panel.js", "wine-inventory-panel.js"),
);
