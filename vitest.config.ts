import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// alias "@/..." sama dengan tsconfig.json
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
