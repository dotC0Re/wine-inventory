// Production build of the dashboard card (spec B.8.4). See vite.bundle.js.
import { defineConfig } from "vite";
import { bundleConfig } from "./vite.bundle.js";

export default defineConfig(
  bundleConfig("card", "src/card/wine-inventory-card.js", "wine-inventory-card.js"),
);
