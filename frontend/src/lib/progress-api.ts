/**
 * Cliente da API de progresso (#40, #45). Rotas do backend (#41): GET /levels, GET /progress e
 * PUT /progress/:levelId.
 * Todo o formato de JSON esperado do backend fica neste arquivo.
 */

export type LevelStatus = "locked" | "unlocked" | "completed";

export interface LevelProgress {
  id: string;
  status: LevelStatus;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Sessão ausente ou expirada");
    this.name = "UnauthorizedError";
  }
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Falha na API (${status})`);
    this.name = "ApiError";
  }
}

const STATUSES: readonly LevelStatus[] = ["locked", "unlocked", "completed"];

/** Qualquer situação desconhecida vira "locked": na dúvida, a fase fica bloqueada. */
export function normalizeStatus(value: unknown): LevelStatus {
  return STATUSES.find((status) => status === value) ?? "locked";
}

/** Contrato do backend (#41): `GET /levels` devolve `[{ id, order, name, status }]`. */
export function parseLevelProgress(payload: unknown): LevelProgress[] {
  if (!Array.isArray(payload)) throw new Error("Resposta inválida de /levels");

  return payload.flatMap((item): LevelProgress[] => {
    if (typeof item !== "object" || item === null) return [];
    const row = item as Record<string, unknown>;
    return typeof row.id === "string" ? [{ id: row.id, status: normalizeStatus(row.status) }] : [];
  });
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`/api${path}`, init);
  if (response.status === 401) throw new UnauthorizedError();
  if (!response.ok) throw new ApiError(response.status);
  return response;
}

export async function fetchLevelProgress(): Promise<LevelProgress[]> {
  const response = await request("/levels", { cache: "no-store" });
  return parseLevelProgress(await response.json());
}

/**
 * Registra a conclusão. O servidor mantém a fase concluída e soma `deaths + 1` às tentativas
 * dela; por isso cada vitória deve ser enviada uma única vez.
 */
export async function saveCompletion(levelId: string, deaths = 0): Promise<void> {
  await request(`/progress/${encodeURIComponent(levelId)}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ deaths }),
  });
}

export interface LevelAttempts {
  levelId: string;
  completed: boolean;
  attempts: number;
  updatedAt: string | null;
}

/** Resumo de desempenho (#45), vindo de `GET /progress`. */
export interface Performance {
  completed: number;
  total: number;
  totalAttempts: number;
  items: LevelAttempts[];
}

const toCount = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;

/**
 * Contrato do backend: `GET /progress` devolve
 * `{ items: [{ levelId, completed, attempts, updatedAt }], summary: { completed, total, totalAttempts } }`.
 */
export function parsePerformance(payload: unknown): Performance {
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Resposta inválida de /progress");
  }
  const body = payload as Record<string, unknown>;
  if (!Array.isArray(body.items)) throw new Error("Resposta inválida de /progress");

  const items = body.items.flatMap((item): LevelAttempts[] => {
    if (typeof item !== "object" || item === null) return [];
    const row = item as Record<string, unknown>;
    if (typeof row.levelId !== "string") return [];
    return [
      {
        levelId: row.levelId,
        completed: row.completed === true,
        attempts: toCount(row.attempts),
        updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
      },
    ];
  });

  const summary =
    typeof body.summary === "object" && body.summary !== null
      ? (body.summary as Record<string, unknown>)
      : {};

  return {
    completed: typeof summary.completed === "number"
      ? toCount(summary.completed)
      : items.filter((item) => item.completed).length,
    total: toCount(summary.total),
    totalAttempts: typeof summary.totalAttempts === "number"
      ? toCount(summary.totalAttempts)
      : items.reduce((sum, item) => sum + item.attempts, 0),
    items,
  };
}

export async function fetchPerformance(): Promise<Performance> {
  const response = await request("/progress", { cache: "no-store" });
  return parsePerformance(await response.json());
}
