/**
 * Cliente da API de progresso (#40). Rotas do backend (#41): GET /levels e PUT /progress/:levelId.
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

/** Registra a conclusão (PUT sem corpo). É idempotente: repetir após uma falha é seguro. */
export async function saveCompletion(levelId: string): Promise<void> {
  await request(`/progress/${encodeURIComponent(levelId)}`, { method: "PUT" });
}
