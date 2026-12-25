import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import type {Plugin} from "vite";

/** Lets the browser fetch the 3D city early without running it; director.ts decides when it runs. */
const fetchCityEarly = (): Plugin => ({
  name: "fetch-city-early",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (_, {bundle}) =>
      Object.values(bundle ?? {}).flatMap((file) =>
        file.type === "chunk" && file.isDynamicEntry
          ? [{tag: "link", attrs: {rel: "modulepreload", crossorigin: true, fetchpriority: "low", href: `/${file.fileName}`}, injectTo: "head" as const}]
          : [],
      ),
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), fetchCityEarly()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
