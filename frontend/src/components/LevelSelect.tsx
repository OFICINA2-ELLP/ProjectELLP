"use client";

import type { Level } from "../game/types";
import type { LevelStatus } from "../lib/progress-api";

export interface LevelItem {
  level: Level;
  status: LevelStatus;
  /** Nome da fase anterior, usado na dica de fase bloqueada. */
  previousName?: string;
}

interface LevelSelectProps {
  items: LevelItem[];
  /** Fase onde o jogador parou: a primeira liberada que ainda não foi concluída. */
  continueId: string | null;
  onSelect: (level: Level) => void;
}

function describe({ level, status, previousName }: LevelItem, continueId: string | null) {
  if (status === "locked") {
    return previousName ? `Bloqueada · conclua a ${previousName}` : "Bloqueada";
  }
  if (status === "completed") return "Concluída";
  return level.id === continueId ? "Continuar" : "Liberada";
}

export default function LevelSelect({ items, continueId, onSelect }: LevelSelectProps) {
  return (
    <section aria-labelledby="fases-titulo">
      <h2 id="fases-titulo" className="mb-1 text-xl font-bold text-slate-900">
        Escolha uma fase
      </h2>
      <p className="mb-4 text-sm text-slate-600">Conclua cada fase para liberar a próxima.</p>

      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const locked = item.status === "locked";
          return (
            <li key={item.level.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => onSelect(item.level)}
                className="flex w-full flex-col items-start gap-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-left transition enabled:hover:border-indigo-400 enabled:hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              >
                <span className="font-semibold">{item.level.name}</span>
                <span className="text-xs">{describe(item, continueId)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
