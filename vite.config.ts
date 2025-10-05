import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import cesium from "vite-plugin-cesium";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Allow Vite dev server to read files from the NASA Challenge folder for local development
    ...(mode === "development" && {
      fs: {
        // include the current project root so Vite can serve this repo's files
        allow: [
          path.resolve(__dirname),
          path.resolve(__dirname, "../NASA Challenge/src"),
        ],
      },
    }),
  },
  plugins: [
    react(), 
    cesium(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // dev-only alias to import NASA Challenge code: import ... from 'nasa-external/...'
      ...(mode === "development" && {
        "nasa-external": path.resolve(__dirname, "../NASA Challenge/src"),
      }),
    },
  },
}));
