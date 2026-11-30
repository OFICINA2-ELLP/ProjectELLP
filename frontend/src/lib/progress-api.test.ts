import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  UnauthorizedError,
  fetchLevelProgress,
  normalizeStatus,
  parseLevelProgress,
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
  it("faz PUT sem corpo em /api/progress/:levelId", async () => {
    const fetchMock = stubFetch(json({}, 200));

    await saveCompletion("level-2");

    expect(fetchMock).toHaveBeenCalledWith("/api/progress/level-2", { method: "PUT" });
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
