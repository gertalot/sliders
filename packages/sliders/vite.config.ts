import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import dts from "vite-plugin-dts";
import { resolve } from "path";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dts({
      include: ["src/**/*"],
      exclude: ["src/**/__docs__/**", "src/**/__test__/**"],
      bundleTypes: true,
      outDirs: ["dist", { dir: "dist", moduleFormat: "cjs" }]
    })
  ],
  build: {
    target: "es2020",
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      name: "Sliders",
      formats: ["es", "umd"],
      fileName: (format) => (format === "es" ? "index.es.js" : "index.umd.cjs")
    },
    rollupOptions: {
      external: ["react", "react-dom"],
      output: {
        globals: {
          react: "React",
          "react-dom": "ReactDOM"
        }
      }
    },
    sourcemap: true,
    emptyOutDir: true
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./setupTests.ts"
  }
});
