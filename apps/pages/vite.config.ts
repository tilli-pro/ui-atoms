import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const playgroundPathRegex = /^\/playground/;
const storybookPathRegex = /^\/storybook/;
const designSystemPathRegex = /^\/design-system/;

/**
 * The GitHub Pages root app. `BASE_URL` is the path the site is served
 * under (`/ui-atoms/` on Pages, set by .github/workflows/pages.yml); the
 * Storybook and the playground are deployed beside it at `storybook/` and
 * `playground/`.
 */
export default defineConfig({
  base: process.env.BASE_URL ?? "/",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5171,
    proxy: {
      "^/playground(/|$)": {
        target: "http://localhost:6009",
        rewrite: (path) => path.replace(playgroundPathRegex, ""),
      },
      "^/recipes(/|$)": {
        target: "http://localhost:6009",
        rewrite: (path) => path.replace(playgroundPathRegex, ""),
      },
      "^/storybook(/|$)": {
        target: "http://localhost:6010",
        rewrite: (path) => path.replace(storybookPathRegex, ""),
      },
      "^/design-system(/|$)": {
        target: "http://localhost:6008",
        rewrite: (path) => path.replace(designSystemPathRegex, ""),
      },
    },
  },
});
