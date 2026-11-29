"use client";

import { useState } from "react";
import GameCanvas from "@/components/GameCanvas";
import { level1 } from "@/game/level1";
import { level2 } from "@/game/level2";

export default function GameProgression() {
  const [phase, setPhase] = useState<1 | 2>(1);
  const [firstPhaseWon, setFirstPhaseWon] = useState(false);

  return (
    <div className="w-full max-w-[800px]">
      <GameCanvas
        level={phase === 1 ? level1 : level2}
        levelKey={phase}
        onWin={() => {
          if (phase === 1) setFirstPhaseWon(true);
        }}
      />

      {phase === 1 && firstPhaseWon && (
        <button
          type="button"
          onClick={() => setPhase(2)}
          className="mx-auto mt-4 block rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
        >
          Ir para a Fase 2
        </button>
      )}
    </div>
  );
}
