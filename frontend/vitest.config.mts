import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "json-summary"],
      reportsDirectory: "coverage",
      // Só o que tem lógica testável: motor do jogo, regras de sessão e componentes.
      include: [
        "src/game/engine.ts",
        "src/game/input.ts",
        "src/game/questions.ts",
        "src/lib/**/*.ts",
        "src/components/GameCanvas.tsx",
        "src/components/TouchControls.tsx",
        "src/components/GameProgression.tsx",
        "src/components/SessionNotice.tsx",
      ],
      thresholds: { lines: 70, branches: 70 },
    },
  },
});
