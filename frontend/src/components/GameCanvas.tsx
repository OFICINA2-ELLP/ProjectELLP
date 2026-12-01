"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { answerQuestion, createState, restart, step } from "@/game/engine";
import { KEY_DIRECTIONS, TOUCH_KEYS, readInput, type TouchDirection } from "@/game/input";
import { level1 } from "@/game/level1";
import { createQuestionPicker } from "@/game/questions";
import type { GameState, GameStatus, Level, Question } from "@/game/types";
import TouchControls from "./TouchControls";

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
  // Direções seguradas no direcional de toque; somam com as do teclado em `readInput`.
  const touchRef = useRef<Set<string>>(new Set());
  const firstOptionRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Com o diálogo aberto, teclado e "R" não podem mexer no jogo por baixo.
  const dialogOpenRef = useRef(false);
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

  const hasQuestion = hud.question !== null;
  useEffect(() => {
    dialogOpenRef.current = hasQuestion;
    if (hasQuestion) firstOptionRef.current?.focus();
  }, [hasQuestion]);

  // Mantém o Tab dentro do diálogo enquanto ele estiver aberto.
  const onDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLButtonElement>("button");
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleRestart = useCallback(() => {
    restart(level, stateRef.current);
    questionRef.current = null;
    setHud(INITIAL_HUD);
    setFeedback(null);
  }, [level]);

  const handleTouch = useCallback((direction: TouchDirection, pressed: boolean) => {
    const key = TOUCH_KEYS[direction];
    if (pressed) touchRef.current.add(key);
    else touchRef.current.delete(key);
  }, []);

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
      // Diálogo aberto: deixa o foco/rolagem do modal funcionar e não reinicia o jogo.
      if (dialogOpenRef.current) return;
      const key = normalize(event.key);
      if (key in KEY_DIRECTIONS) {
        event.preventDefault();
        pressed.add(key);
      } else if (key === "r") {
        handleRestart();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => pressed.delete(normalize(event.key));
    const touchPressed = touchRef.current;
    const onBlur = () => {
      pressed.clear();
      touchPressed.clear();
    };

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
      step(level, state, readInput(pressed, touchRef.current), dt);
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
      touchPressed.clear();
    };
  }, [handleRestart, level]);

  return (
    // Em celular deitado o direcional fica ao lado do mapa; em pé, abaixo dele.
    <div className="flex w-full max-w-[800px] flex-col gap-3 pointer-coarse:landscape:max-w-none pointer-coarse:landscape:flex-row pointer-coarse:landscape:items-center">
      <div
        className="mx-auto w-full min-w-0 flex-1"
        // O mapa nunca fica mais alto que a tela: reduz a largura para manter a proporção.
        style={{ maxWidth: `min(100%, 800px, calc((100dvh - 11rem) * ${level.width / level.height}))` }}
      >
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

          {hud.status === "countdown" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60 text-white">
              <p className="text-sm">Resposta correta! Prepare-se…</p>
              <p className="text-5xl font-bold sm:text-7xl">{hud.countdown}</p>
            </div>
          )}

          {hud.status === "won" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/70 p-3 text-center text-white sm:gap-4 sm:p-4">
              <h2 className="text-2xl font-bold sm:text-3xl">Fase concluída!</h2>
              <p className="text-sm">Mortes: {hud.deaths}</p>
              <button
                type="button"
                onClick={handleRestart}
                className="touch-manipulation rounded-xl bg-white px-5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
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

        <p className="mt-3 text-center text-xs text-slate-500 pointer-coarse:landscape:hidden">
          <span className="pointer-coarse:hidden">Setas ou WASD para mover · </span>
          <span className="hidden pointer-coarse:inline">Use o direcional na tela · </span>
          Pegue as moedas, responda às perguntas e chegue à zona verde
          <span className="pointer-coarse:hidden"> · R reinicia</span>
        </p>
      </div>

      <TouchControls onChange={handleTouch} />

      {hud.question && (
        // Tela cheia e rolável: em celular o mapa é pequeno demais para pergunta + 4 respostas.
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pergunta-titulo"
          onKeyDown={onDialogKeyDown}
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/85 text-white"
        >
          <div className="flex min-h-full flex-col items-center justify-center gap-4 p-4">
            <p className="text-xs uppercase tracking-wide text-amber-300">
              Responda para continuar
            </p>
            <h2 id="pergunta-titulo" className="max-w-md text-center text-lg font-bold sm:text-xl">
              {hud.question.prompt}
            </h2>
            <div className="grid w-full max-w-md gap-2 sm:grid-cols-2">
              {hud.question.options.map((option, i) => (
                <button
                  key={option}
                  ref={i === 0 ? firstOptionRef : undefined}
                  type="button"
                  onClick={() => handleAnswer(i)}
                  className="min-h-11 touch-manipulation rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
