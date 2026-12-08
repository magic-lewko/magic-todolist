import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  base: "/magic-todolist/",
  plugins: [svelte()],
  clearScreen: false,
  server: { host: "127.0.0.1", port: 4300, strictPort: true },
  test: { include: ["src/**/*.test.ts", "apps-script/**/*.test.ts"] },
});
