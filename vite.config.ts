import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

import { cloudflare } from "@cloudflare/vite-plugin";

import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  plugins: [react(), cloudflare()],
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-vendor",
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/,
              priority: 100,
            },
            {
              name: "supabase-vendor",
              test: /node_modules[\\/]@supabase[\\/]/,
              priority: 90,
            },
            {
              name: "radix-vendor",
              test: /node_modules[\\/]@radix-ui[\\/]/,
              priority: 80,
            },
            {
              name: "date-vendor",
              test: /node_modules[\\/](date-fns|rrule|react-day-picker)[\\/]/,
              priority: 70,
            },
            {
              name: "i18n-vendor",
              test: /node_modules[\\/](i18next|react-i18next)[\\/]/,
              priority: 60,
            },
            {
              name: "vendor",
              test: /node_modules[\\/]/,
              priority: 0,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
  },
});