import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node", env: { DATABASE_URL: process.env.TEST_DATABASE_URL || "memory://" }, testTimeout: 60000, hookTimeout: 120000 },
});
