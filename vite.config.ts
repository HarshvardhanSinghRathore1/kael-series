import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  publicDir: path.resolve(__dirname, "public"),
  server: {
    port: 5175,
    fs: {
      allow: [path.resolve(__dirname)],
    },
  },
  build: {
    outDir: "dist-viewer",
  },
});
