import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// O GitHub Pages serve o app em /nomos-tonon/; no desenvolvimento, na raiz.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/nomos-tonon/" : "/",
  plugins: [react()],
}));
