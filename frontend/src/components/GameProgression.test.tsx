// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Level } from "@/game/types";
import GameProgression from "./GameProgression";

// O jogo em si é testado em GameCanvas.test.tsx: aqui só importa a troca de fases.
vi.mock("@/components/GameCanvas", () => ({
  default: ({ level, onWin }: { level: Level; onWin: () => void }) => (
    <div>
      <p data-testid="fase">{level.id}</p>
      <button type="button" onClick={onWin}>
        vencer
      </button>
    </div>
  ),
}));

afterEach(cleanup);

describe("GameProgression (RF16, RF17)", () => {
  it("começa na primeira fase, sem botão de próxima fase", () => {
    render(<GameProgression />);
    expect(screen.getByTestId("fase").textContent).toBe("level-1");
    expect(screen.queryByRole("button", { name: /Ir para a/ })).toBeNull();
  });

  it("só oferece a próxima fase depois de vencer a atual", () => {
    render(<GameProgression />);
    fireEvent.click(screen.getByRole("button", { name: "vencer" }));

    fireEvent.click(screen.getByRole("button", { name: "Ir para a Fase 2" }));

    expect(screen.getByTestId("fase").textContent).toBe("level-2");
    expect(screen.queryByRole("button", { name: /Ir para a/ })).toBeNull();
  });

  it("percorre todas as fases em ordem e não oferece nada depois da última", () => {
    render(<GameProgression />);
    for (const next of ["Fase 2", "Fase 3", "Fase 4"]) {
      fireEvent.click(screen.getByRole("button", { name: "vencer" }));
      fireEvent.click(screen.getByRole("button", { name: `Ir para a ${next}` }));
    }
    expect(screen.getByTestId("fase").textContent).toBe("level-4");

    fireEvent.click(screen.getByRole("button", { name: "vencer" }));

    expect(screen.queryByRole("button", { name: /Ir para a/ })).toBeNull();
  });
});
