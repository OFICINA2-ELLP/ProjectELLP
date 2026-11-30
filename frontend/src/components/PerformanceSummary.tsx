"use client";

import { useEffect, useState } from "react";
import { LEVELS } from "../game/levels";
import { redirectToLogin } from "../lib/navigation";
import { UnauthorizedError, fetchPerformance, type Performance } from "../lib/progress-api";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; data: Performance };

const plural = (count: number) => `${count} ${count === 1 ? "tentativa" : "tentativas"}`;

const buttonClass =
  "rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

/** Resumo de desempenho (#45): fases concluídas e tentativas, sempre lidas do servidor. */
export default function PerformanceSummary() {
  const [state, setState] = useState<State>({ kind: "loading" });
  // Muda a cada "Tentar novamente", para refazer a leitura.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchPerformance()
      .then((data) => {
        if (!cancelled) setState({ kind: "ready", data });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof UnauthorizedError) redirectToLogin();
        else setState({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setState({ kind: "loading" });
    setAttempt((current) => current + 1);
  };

  let body;
  if (state.kind === "loading") {
    body = (
      <p role="status" className="text-sm text-slate-700">
        Carregando seu desempenho…
      </p>
    );
  } else if (state.kind === "error") {
    body = (
      <div role="alert" className="flex flex-col items-start gap-2 text-sm text-slate-800">
        <p className="font-semibold">Não foi possível carregar seu desempenho.</p>
        <button type="button" onClick={retry} className={buttonClass}>
          Tentar novamente
        </button>
      </div>
    );
  } else if (state.data.completed === 0 && state.data.totalAttempts === 0) {
    body = (
      <p className="text-sm text-slate-700">
        Você ainda não concluiu nenhuma fase. Jogue a Fase 1 para ver seu desempenho aqui.
      </p>
    );
  } else {
    const { data } = state;
    const byLevel = new Map(data.items.map((item) => [item.levelId, item]));
    body = (
      <>
        <p className="text-sm text-slate-800">
          Fases concluídas: <strong>{`${data.completed} de ${data.total || LEVELS.length}`}</strong>
          {" · "}
          Tentativas: <strong>{data.totalAttempts}</strong>
        </p>
        <ul className="mt-2 divide-y divide-slate-200 text-sm">
          {LEVELS.map((level) => {
            const item = byLevel.get(level.id);
            return (
              <li key={level.id} className="flex justify-between gap-3 py-1.5">
                <span className="font-medium">{level.name}</span>
                <span className="text-slate-700">
                  {item?.completed ? "Concluída" : "Não concluída"} · {plural(item?.attempts ?? 0)}
                </span>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  return (
    <section
      aria-labelledby="desempenho-titulo"
      className="mt-6 rounded-xl border border-slate-300 bg-white px-4 py-3"
    >
      <h2 id="desempenho-titulo" className="mb-2 text-lg font-bold text-slate-900">
        Seu desempenho
      </h2>
      {body}
    </section>
  );
}
