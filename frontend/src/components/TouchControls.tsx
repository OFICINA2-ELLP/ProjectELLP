"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { TouchDirection } from "../game/input";

interface TouchControlsProps {
  /** Chamado ao pressionar (`true`) e ao soltar (`false`) cada direção. */
  onChange: (direction: TouchDirection, pressed: boolean) => void;
}

const BUTTONS: { direction: TouchDirection; label: string; symbol: string; cell: string }[] = [
  { direction: "up", label: "Mover para cima", symbol: "↑", cell: "col-start-2 row-start-1" },
  { direction: "left", label: "Mover para a esquerda", symbol: "←", cell: "col-start-1 row-start-2" },
  { direction: "right", label: "Mover para a direita", symbol: "→", cell: "col-start-3 row-start-2" },
  { direction: "down", label: "Mover para baixo", symbol: "↓", cell: "col-start-2 row-start-3" },
];

function DirectionButton({
  direction,
  label,
  symbol,
  cell,
  onChange,
}: (typeof BUTTONS)[number] & Pick<TouchControlsProps, "onChange">) {
  const [active, setActive] = useState(false);
  // Evita avisar "soltou" duas vezes (pointerup + perda de captura).
  const down = useRef(false);

  const press = () => {
    if (down.current) return;
    down.current = true;
    setActive(true);
    onChange(direction, true);
  };
  const release = () => {
    if (!down.current) return;
    down.current = false;
    setActive(false);
    onChange(direction, false);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    // Mantém o toque no botão mesmo que o dedo escorregue para fora dele.
    event.currentTarget.setPointerCapture?.(event.pointerId);
    press();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    press();
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") release();
  };

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={release}
      onContextMenu={(event) => event.preventDefault()}
      className={`${cell} h-14 w-14 [@media(min-height:640px)]:h-16 [@media(min-height:640px)]:w-16 touch-none select-none rounded-2xl text-3xl font-bold text-white shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${
        active ? "bg-indigo-900" : "bg-indigo-600"
      }`}
    >
      <span aria-hidden="true">{symbol}</span>
    </button>
  );
}

/**
 * Direcional na tela. Cada botão se comporta como a seta do teclado; apertar dois
 * ao mesmo tempo (multitoque) anda na diagonal. Só aparece em telas de toque.
 */
export default function TouchControls({ onChange }: TouchControlsProps) {
  return (
    <div
      role="group"
      aria-label="Direcional"
      data-testid="touch-controls"
      className="mx-auto hidden grid-cols-3 grid-rows-3 gap-1 pointer-coarse:grid"
    >
      {BUTTONS.map((button) => (
        <DirectionButton key={button.direction} {...button} onChange={onChange} />
      ))}
    </div>
  );
}
