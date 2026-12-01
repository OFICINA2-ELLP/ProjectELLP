"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LEVELS } from "../game/levels";
import type { Level } from "../game/types";
import { redirectToLogin } from "../lib/navigation";
import {
  UnauthorizedError,
  fetchLevelProgress,
  saveCompletion,
  type LevelProgress,
  type LevelStatus,
} from "../lib/progress-api";
import GameCanvas from "./GameCanvas";
import LevelSelect from "./LevelSelect";
import PerformanceSummary from "./PerformanceSummary";

type Statuses = Record<string, LevelStatus>;
type Load = { kind: "loading" } | { kind: "error" } | { kind: "ready"; statuses: Statuses };
type Save = "idle" | "saving" | "saved" | "error";
/** Vitória ainda não confirmada. `saved` indica que o PUT já foi aceito (só a releitura falta). */
type PendingWin = { level: Level; deaths: number; saved: boolean };

const toStatuses = (rows: LevelProgress[]): Statuses =>
  Object.fromEntries(rows.map((row) => [row.id, row.status]));

/** Fase que o servidor não listou fica bloqueada. */
const statusOf = (statuses: Statuses, level: Level): LevelStatus => statuses[level.id] ?? "locked";

const buttonClass =
  "rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

function SaveStatus({
  save,
  showSaved,
  onRetry,
}: {
  save: Save;
  showSaved: boolean;
  onRetry: () => void;
}) {
  if (save === "saving") {
    return (
      <p role="status" className="mt-4 text-center text-sm text-slate-700">
        Salvando seu progresso…
      </p>
    );
  }
  if (save === "error") {
    return (
      <div
        role="alert"
        className="mt-4 flex flex-col items-center gap-2 rounded-lg bg-rose-100 px-3 py-3 text-center text-sm text-rose-900"
      >
        <p className="font-semibold">
          Não foi possível salvar seu progresso. A próxima fase continua bloqueada até o
          salvamento.
        </p>
        <button type="button" onClick={onRetry} className={buttonClass}>
          Tentar novamente
        </button>
      </div>
    );
  }
  if (save === "saved" && showSaved) {
    return (
      <p role="status" className="mt-4 text-center text-sm font-medium text-emerald-800">
        Progresso salvo.
      </p>
    );
  }
  return null;
}

export default function GameProgression() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [playing, setPlaying] = useState<Level | null>(null);
  const [won, setWon] = useState<Level | null>(null);
  const [save, setSave] = useState<Save>("idle");
  // Vitória que o servidor ainda não confirmou (para "Tentar novamente").
  const pendingWin = useRef<PendingWin | null>(null);
  // Só a gravação mais recente atualiza a tela.
  const latestSave = useRef(0);

  // Muda a cada "Tentar novamente" da carga inicial, para refazer a leitura.
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchLevelProgress()
      .then((rows) => {
        if (!cancelled) setLoad({ kind: "ready", statuses: toStatuses(rows) });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof UnauthorizedError) redirectToLogin();
        else setLoad({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  /** Envia a conclusão e só então relê as fases: quem libera a próxima é o servidor. */
  const persist = useCallback(async (win: PendingWin) => {
    const mine = ++latestSave.current;
    pendingWin.current = win;
    setSave("saving");
    try {
      // O servidor soma as tentativas a cada PUT: se ele já foi aceito, só relê as fases.
      if (!win.saved) {
        await saveCompletion(win.level.id, win.deaths);
        win.saved = true;
      }
      const rows = await fetchLevelProgress();
      if (mine !== latestSave.current) return;
      setLoad({ kind: "ready", statuses: toStatuses(rows) });
      pendingWin.current = null;
      setSave("saved");
    } catch (error) {
      if (error instanceof UnauthorizedError) redirectToLogin();
      else if (mine === latestSave.current) setSave("error");
    }
  }, []);

  // Chamado uma vez por vitória pelo GameCanvas.
  const handleWin = useCallback(
    ({ level, deaths }: { level: Level; deaths: number }) => {
      setWon(level);
      void persist({ level, deaths, saved: false });
    },
    [persist],
  );

  const retrySave = useCallback(() => {
    if (pendingWin.current) void persist(pendingWin.current);
  }, [persist]);

  const retryLoad = () => {
    setLoad({ kind: "loading" });
    setLoadAttempt((attempt) => attempt + 1);
  };

  const startLevel = (level: Level) => {
    setPlaying(level);
    setWon(null);
    setSave((current) => (current === "saved" ? "idle" : current));
  };

  const leaveLevel = () => {
    setPlaying(null);
    setWon(null);
    setSave((current) => (current === "saved" ? "idle" : current));
  };

  if (load.kind === "loading") {
    return (
      <p role="status" className="text-center text-slate-700">
        Carregando suas fases…
      </p>
    );
  }

  if (load.kind === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 text-center text-slate-800">
        <p className="font-semibold">Não foi possível carregar suas fases.</p>
        <button type="button" onClick={retryLoad} className={buttonClass}>
          Tentar novamente
        </button>
      </div>
    );
  }

  const { statuses } = load;

  if (!playing) {
    const items = LEVELS.map((level, index) => ({
      level,
      status: statusOf(statuses, level),
      previousName: index > 0 ? LEVELS[index - 1].name : undefined,
    }));
    const continueId = items.find((item) => item.status === "unlocked")?.level.id ?? null;

    return (
      <div className="w-full max-w-[800px]">
        <LevelSelect items={items} continueId={continueId} onSelect={startLevel} />
        {/* A chave refaz a leitura quando o salvamento termina, para o resumo não ficar defasado. */}
        <PerformanceSummary key={save} />
        <SaveStatus save={save} showSaved={false} onRetry={retrySave} />
      </div>
    );
  }

  // Primeira fase liberada pelo servidor, e não a seguinte na ordem do catálogo:
  // rejogar uma fase já concluída não pode oferecer outra fase concluída.
  const next: Level | undefined = won
    ? LEVELS.find((level) => statusOf(statuses, level) === "unlocked")
    : undefined;
  // A próxima fase só aparece depois que o servidor confirmou o salvamento e a liberou.
  const canGoNext = save === "saved" && next !== undefined && statusOf(statuses, next) !== "locked";

  return (
    <div className="w-full max-w-[800px]">
      <button
        type="button"
        onClick={leaveLevel}
        className="mb-3 text-sm font-medium text-indigo-700 hover:underline"
      >
        ← Voltar às fases
      </button>

      <GameCanvas level={playing} levelKey={playing.id} onWin={handleWin} />

      <SaveStatus save={save} showSaved={won !== null} onRetry={retrySave} />

      {canGoNext && next && (
        <button
          type="button"
          onClick={() => startLevel(next)}
          className={`mx-auto mt-4 block ${buttonClass}`}
        >
          Ir para a {next.name}
        </button>
      )}
    </div>
  );
}
