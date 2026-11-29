"use client";

import { useState } from "react";
import GameCanvas from "@/components/GameCanvas";
import { level1 } from "@/game/level1";
import { level2 } from "@/game/level2";
import { level3 } from "@/game/level3";
import { level4 } from "@/game/level4";

const LEVELS = [level1, level2, level3, level4];

export default function GameProgression() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [levelWon, setLevelWon] = useState(false);

  const level = LEVELS[levelIndex];
  const nextLevel = LEVELS[levelIndex + 1];

  return (
    <div className="w-full max-w-[800px]">
      <GameCanvas
        level={level}
        levelKey={levelIndex}
        onWin={() => setLevelWon(true)}
      />

      {levelWon && nextLevel && (
        <button
          type="button"
          onClick={() => {
            setLevelWon(false);
            setLevelIndex(levelIndex + 1);
          }}
          className="mx-auto mt-4 block rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
        >
          Ir para a {nextLevel.name}
        </button>
      )}
    </div>
  );
}
