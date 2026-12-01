import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  UnauthorizedError,
  fetchLevelProgress,
  fetchPerformance,
  normalizeStatus,
  parseLevelProgress,
  parsePerformance,
  saveCompletion,
} from "./progress-api";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("normalizeStatus", () => {
  it.each(["locked", "unlocked", "completed"])("mantém %s", (status) => {
    expect(normalizeStatus(status)).toBe(status);
  });

  it("situação desconhecida ou ausente fica bloqueada", () => {
    expect(normalizeStatus("liberada")).toBe("locked");
    expect(normalizeStatus("UNLOCKED")).toBe("locked");
    expect(normalizeStatus(undefined)).toBe("locked");
    expect(normalizeStatus(42)).toBe("locked");
  });
});

describe("parseLevelProgress", () => {
  it("lê o formato do backend e ignora campos extras", () => {
    expect(
      parseLevelProgress([
        { id: "level-1", order: 1, name: "Fase 1", status: "completed" },
        { id: "level-2", order: 2, name: "Fase 2", status: "unlocked" },
      ]),
    ).toEqual([
      { id: "level-1", status: "completed" },
      { id: "level-2", status: "unlocked" },
    ]);
  });

  it("ignora itens sem id e rejeita resposta que não é lista", () => {
    expect(parseLevelProgress([{ status: "unlocked" }, null, { id: "level-2" }])).toEqual([
      { id: "level-2", status: "locked" },
    ]);
    expect(() => parseLevelProgress({ levels: [] })).toThrow();
    expect(() => parseLevelProgress(null)).toThrow();
  });
});

describe("fetchLevelProgress", () => {
  it("lê /api/levels sem cache", async () => {
    const fetchMock = stubFetch(json([{ id: "level-1", status: "unlocked" }]));

    await expect(fetchLevelProgress()).resolves.toEqual([{ id: "level-1", status: "unlocked" }]);
    expect(fetchMock).toHaveBeenCalledWith("/api/levels", { cache: "no-store" });
  });

  it("401 vira UnauthorizedError e outros erros viram ApiError", async () => {
    stubFetch(json({}, 401));
    await expect(fetchLevelProgress()).rejects.toBeInstanceOf(UnauthorizedError);

    stubFetch(json({}, 500));
    await expect(fetchLevelProgress()).rejects.toMatchObject({ name: "ApiError", status: 500 });
  });
});

describe("saveCompletion", () => {
  it("faz PUT em /api/progress/:levelId com as mortes da partida", async () => {
    const fetchMock = stubFetch(json({}, 200));

    await saveCompletion("level-2", 3);

    expect(fetchMock).toHaveBeenCalledWith("/api/progress/level-2", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deaths: 3 }),
    });
  });

  it("sem mortes informadas envia deaths 0", async () => {
    const fetchMock = stubFetch(json({}, 200));

    await saveCompletion("level-1");

    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({ deaths: 0 });
  });

  it("codifica o id na URL", async () => {
    const fetchMock = stubFetch(json({}, 200));

    await saveCompletion("fase 1/ä");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/progress/fase%201%2F%C3%A4");
  });

  it("401 vira UnauthorizedError e falha do servidor vira ApiError", async () => {
    stubFetch(json({}, 401));
    await expect(saveCompletion("level-1")).rejects.toBeInstanceOf(UnauthorizedError);

    stubFetch(json({}, 503));
    const error = await saveCompletion("level-1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(503);
  });
});

describe("parsePerformance", () => {
  it("lê o formato de GET /progress", () => {
    expect(
      parsePerformance({
        items: [
          { levelId: "level-1", completed: true, attempts: 4, updatedAt: "2026-11-29T12:00:00.000Z" },
          { levelId: "level-2", completed: false, attempts: 2, updatedAt: "2026-11-29T13:00:00.000Z" },
        ],
        summary: { completed: 1, total: 4, totalAttempts: 6, currentLevelId: "level-2" },
      }),
    ).toEqual({
      completed: 1,
      total: 4,
      totalAttempts: 6,
      items: [
        { levelId: "level-1", completed: true, attempts: 4, updatedAt: "2026-11-29T12:00:00.000Z" },
        { levelId: "level-2", completed: false, attempts: 2, updatedAt: "2026-11-29T13:00:00.000Z" },
      ],
    });
  });

  it("ignora itens inválidos e trata campos ausentes ou negativos como zero", () => {
    expect(
      parsePerformance({
        items: [{ completed: true }, null, { levelId: "level-1", attempts: -3 }],
      }),
    ).toEqual({
      completed: 0,
      total: 0,
      totalAttempts: 0,
      items: [{ levelId: "level-1", completed: false, attempts: 0, updatedAt: null }],
    });
  });

  it("rejeita resposta que não tem a lista de itens", () => {
    expect(() => parsePerformance([])).toThrow();
    expect(() => parsePerformance({ summary: {} })).toThrow();
    expect(() => parsePerformance(null)).toThrow();
  });
});

describe("fetchPerformance", () => {
  it("lê /api/progress sem cache", async () => {
    const fetchMock = stubFetch(json({ items: [], summary: { total: 4 } }));

    await expect(fetchPerformance()).resolves.toEqual({
      completed: 0,
      total: 4,
      totalAttempts: 0,
      items: [],
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/progress", { cache: "no-store" });
  });

  it("401 vira UnauthorizedError e outros erros viram ApiError", async () => {
    stubFetch(json({}, 401));
    await expect(fetchPerformance()).rejects.toBeInstanceOf(UnauthorizedError);

    stubFetch(json({}, 500));
    await expect(fetchPerformance()).rejects.toMatchObject({ name: "ApiError", status: 500 });
  });
});
