import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

// Pruebas unitarias y de componentes del frontend (jsdom + Testing Library).
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      name: "frontend-unit",
      environment: "jsdom",
      include: ["src/**/*.test.{ts,tsx}"],
      setupFiles: ["src/test/setup.ts"],
      restoreMocks: true,
      css: false,
      reporters: process.env.CI ? ["default", "junit", "github-actions"] : ["default"],
      outputFile: { junit: "reports/junit.xml" },
      coverage: {
        provider: "v8",
        include: ["src/**/*.{ts,tsx}"],
        exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/main.tsx", "src/vite-env.d.ts"],
        reporter: ["text-summary", "lcov", "html"],
        reportsDirectory: "reports/coverage",
      },
    },
  })
);
