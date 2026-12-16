import path from "node:path";
import { defineConfig } from "vitest/config";

// Pruebas unitarias del backend: lógica pura de src/lib y route handlers con
// Prisma simulado. No necesitan base de datos ni servidor (eso lo cubren las
// pruebas de API en /tests).
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    name: "backend-unit",
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    setupFiles: ["tests/helpers/setup.ts"],
    restoreMocks: true,
    reporters: process.env.CI ? ["default", "junit", "github-actions"] : ["default"],
    outputFile: { junit: "reports/junit.xml" },
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/app/**/*.ts"],
      exclude: ["src/lib/prisma.ts"],
      reporter: ["text-summary", "lcov", "html"],
      reportsDirectory: "reports/coverage",
    },
  },
});
