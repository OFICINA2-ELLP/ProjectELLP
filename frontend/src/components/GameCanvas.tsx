"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answerQuestion, createState, restart, step } from "@/game/engine";
import { level1 } from "@/game/level1";
import { createQuestionPicker } from "@/game/questions";
import type { GameState, GameStatus, Input, Level, Question } from "@/game/types";

const KEY_DIRECTIONS: Record<string, { dx?: -1 | 1; dy?: -1 | 1 }> = {
  ArrowUp: { dy: -1 },
  ArrowDown: { dy: 1 },
  ArrowLeft: { dx: -1 },
  ArrowRight: { dx: 1 },
  w: { dy: -1 },
  s: { dy: 1 },
  a: { dx: -1 },
  d: { dx: 1 },
};

function readInput(pressed: Set<string>): Input {
  let dx = 0;
  let dy = 0;

  pressed.forEach((key) => {
    const direction = KEY_DIRECTIONS[key];
    dx += direction?.dx ?? 0;
    dy += direction?.dy ?? 0;
  });

  return { dx: Math.sign(dx) as Input["dx"], dy: Math.sign(dy) as Input["dy"] };
}

function draw(ctx: CanvasRenderingContext2D, level: Level, state: GameState) {
  const { width, height, startZone, goalZone, walls, coins, playerSize } = level;

  // Piso xadrez
  const tile = 40;
  for (let ty = 0; ty < height / tile; ty++) {
    for (let tx = 0; tx < width / tile; tx++) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? "#e8e8f5" : "#f7f7ff";
      ctx.fillRect(tx * tile, ty * tile, tile, tile);
    }
  }

  // Zonas de início e objetivo
  ctx.fillStyle = "#b9f0b9";
  ctx.fillRect(startZone.x, startZone.y, startZone.w, startZone.h);
  ctx.fillRect(goalZone.x, goalZone.y, goalZone.w, goalZone.h);

  // Paredes
  ctx.fillStyle = "#1f2540";
  walls.forEach((wall) => ctx.fillRect(wall.x, wall.y, wall.w, wall.h));

  // Moedas
  coins.forEach((coin, i) => {
    if (state.collected[i]) return;
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#a16207";
    ctx.stroke();
  });

  // Inimigos
  state.enemies.forEach((enemy, i) => {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, level.enemies[i].radius, 0, Math.PI * 2);
    ctx.fillStyle = "#2563eb";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0b1b4d";
    ctx.stroke();
  });

  // Jogador
  const px = state.player.x - playerSize / 2;
  const py = state.player.y - playerSize / 2;
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(px, py, playerSize, playerSize);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#450a0a";
  ctx.strokeRect(px, py, playerSize, playerSize);
}

interface Hud {
  deaths: number;
  coins: number;
  status: GameStatus;
  countdown: number;
  question: Question | null;
}

interface Feedback {
  kind: "collision" | "wrong-answer";
  message: string;
}

interface GameCanvasProps {
  level?: Level;
  /** ID da fase quando houver fases com o mesmo nome. */
  levelKey?: string | number;
  onWin?: (result: { level: Level; deaths: number }) => void;
}

const INITIAL_HUD: Hud = {
  deaths: 0,
  coins: 0,
  status: "playing",
  countdown: 0,
  question: null,
};

export default function GameCanvas({ level = level1, levelKey, onWin }: GameCanvasProps) {
  return <GameSession key={levelKey ?? level.name} level={level} onWin={onWin} />;
}

function GameSession({
  level,
  onWin,
}: {
  level: Level;
  onWin?: GameCanvasProps["onWin"];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState>(createState(level));
  const questionRef = useRef<Question | null>(null);
  const questionPickerRef = useRef<(() => Question) | null>(null);
  const onWinRef = useRef(onWin);
  const [hud, setHud] = useState<Hud>(INITIAL_HUD);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [showPhaseIntro, setShowPhaseIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowPhaseIntro(false), 850);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!feedback) return;

    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    onWinRef.current = onWin;
  }, [onWin]);

  const handleRestart = useCallback(() => {
    restart(level, stateRef.current);
    questionRef.current = null;
    setHud(INITIAL_HUD);
    setFeedback(null);
  }, [level]);

  const handleAnswer = useCallback((optionIndex: number) => {
    const question = questionRef.current;
    const state = stateRef.current;
    if (!question || state.status !== "question") return;

    const correct = optionIndex === question.correctIndex;
    answerQuestion(level, state, correct);
    questionRef.current = null;
    setFeedback(
      correct
        ? null
        : { kind: "wrong-answer", message: "Resposta incorreta. Você voltou ao início." },
    );
  }, [level]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const pressed = new Set<string>();
    const normalize = (key: string) => (key.length === 1 ? key.toLowerCase() : key);

    const onKeyDown = (event: KeyboardEvent) => {
      const key = normalize(event.key);
      if (key in KEY_DIRECTIONS) {
        event.preventDefault();
        pressed.add(key);
      } else if (key === "r") {
        handleRestart();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => pressed.delete(normalize(event.key));
    const onBlur = () => pressed.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const state = stateRef.current;
      const wasWon = state.status === "won";
      const deathsBeforeStep = state.deaths;
      step(level, state, readInput(pressed), dt);
      if (state.deaths > deathsBeforeStep) {
        setFeedback({ kind: "collision", message: "Você bateu em um inimigo. Tente de novo!" });
      }
      draw(ctx, level, state);

      if (state.status === "question" && !questionRef.current) {
        questionPickerRef.current ??= createQuestionPicker(level.id);
        questionRef.current = questionPickerRef.current();
      }

      const deaths = state.deaths;
      const coins = state.collected.filter(Boolean).length;
      const status = state.status;
      const countdown = Math.ceil(state.countdown);
      const question = status === "question" ? questionRef.current : null;

      setHud((prev) =>
        prev.deaths === deaths &&
        prev.coins === coins &&
        prev.status === status &&
        prev.countdown === countdown &&
        prev.question === question
          ? prev
          : { deaths, coins, status, countdown, question },
      );

      frame = requestAnimationFrame(loop);

      if (!wasWon && status === "won") {
        onWinRef.current?.({ level, deaths });
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [handleRestart, level]);

  return (
    <div className="w-full max-w-[800px]">
      <div className="mb-3 flex items-center justify-between text-sm font-medium text-slate-700">
        <span>{level.name}</span>
        <span>Moedas: {hud.coins}/{level.coins.length}</span>
        <span>Mortes: {hud.deaths}</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl shadow-xl ring-1 ring-slate-300">
        <canvas
          ref={canvasRef}
          width={level.width}
          height={level.height}
          className="block h-auto w-full"
          aria-label="Mapa do jogo"
        />

        {feedback?.kind === "collision" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl bg-rose-500/10 ring-4 ring-inset ring-rose-600"
          />
        )}

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 grid place-items-center bg-slate-900/50 motion-safe:transition-opacity motion-safe:duration-300 ${showPhaseIntro && hud.status === "playing" && !feedback ? "opacity-100" : "opacity-0"}`}
        >
          <span className="rounded-lg bg-slate-900 px-4 py-2 text-2xl font-bold text-white">
            {level.name}
          </span>
        </div>

        {hud.question && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-900/80 p-4 text-white">
            <p className="text-xs uppercase tracking-wide text-amber-300">
              Responda para continuar
            </p>
            <h2 className="max-w-md text-center text-lg font-bold sm:text-xl">
              {hud.question.prompt}
            </h2>
            <div className="grid w-full max-w-md gap-2 sm:grid-cols-2">
              {hud.question.options.map((option, i) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleAnswer(i)}
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-100"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )}

        {hud.status === "countdown" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60 text-white">
            <p className="text-sm">Resposta correta! Prepare-se…</p>
            <p className="text-7xl font-bold">{hud.countdown}</p>
          </div>
        )}

        {hud.status === "won" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-900/70 p-4 text-center text-white">
            <h2 className="text-3xl font-bold">Fase concluída!</h2>
            <p className="text-sm">Mortes: {hud.deaths}</p>
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-xl bg-white px-5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              Jogar novamente
            </button>
          </div>
        )}
      </div>

      <div role="status" className="mt-3 min-h-10">
        {feedback && (
          <p className="rounded-lg bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-900">
            {feedback.message}
          </p>
        )}
      </div>

      <p className="mt-3 text-center text-xs text-slate-500">
        Setas ou WASD para mover · Pegue as moedas, responda às perguntas e chegue à zona verde · R reinicia
      </p>
    </div>
  );
}
