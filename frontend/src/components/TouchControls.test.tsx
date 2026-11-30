// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TouchControls from "./TouchControls";

afterEach(cleanup);

const setup = () => {
  const onChange = vi.fn();
  render(<TouchControls onChange={onChange} />);
  return { onChange, button: (name: RegExp) => screen.getByRole("button", { name }) };
};

describe("TouchControls", () => {
  it("tem os quatro botões, com nome acessível", () => {
    const { button } = setup();
    for (const name of [/cima/, /baixo/, /esquerda/, /direita/]) {
      expect(button(name)).toBeTruthy();
    }
    expect(screen.getByRole("group", { name: "Direcional" })).toBeTruthy();
  });

  it("pressionar e soltar avisa a direção uma vez cada", () => {
    const { onChange, button } = setup();

    fireEvent.pointerDown(button(/direita/));
    expect(onChange).toHaveBeenCalledWith("right", true);

    fireEvent.pointerUp(button(/direita/));
    fireEvent.lostPointerCapture(button(/direita/));
    expect(onChange.mock.calls).toEqual([
      ["right", true],
      ["right", false],
    ]);
  });

  it("toque cancelado pelo sistema também solta o botão", () => {
    const { onChange, button } = setup();

    fireEvent.pointerDown(button(/cima/));
    fireEvent.pointerCancel(button(/cima/));

    expect(onChange).toHaveBeenLastCalledWith("up", false);
  });

  it("dois botões ao mesmo tempo (diagonal) ficam pressionados de forma independente", () => {
    const { onChange, button } = setup();

    fireEvent.pointerDown(button(/direita/));
    fireEvent.pointerDown(button(/cima/));
    fireEvent.pointerUp(button(/direita/));

    expect(onChange.mock.calls).toEqual([
      ["right", true],
      ["up", true],
      ["right", false],
    ]);
  });

  it("soltar sem ter pressionado não avisa nada", () => {
    const { onChange, button } = setup();

    fireEvent.pointerUp(button(/baixo/));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("o direcional também funciona pelo teclado (Espaço) e solta ao perder o foco", () => {
    const { onChange, button } = setup();

    fireEvent.keyDown(button(/esquerda/), { key: " " });
    fireEvent.keyDown(button(/esquerda/), { key: " " }); // repetição do SO
    fireEvent.blur(button(/esquerda/));

    expect(onChange.mock.calls).toEqual([
      ["left", true],
      ["left", false],
    ]);
  });

  it("menu de contexto (toque longo) é bloqueado", () => {
    const { button } = setup();
    const notPrevented = fireEvent.contextMenu(button(/cima/));
    expect(notPrevented).toBe(false);
  });
});
