/** Situação da fase para o usuário autenticado. */
export type LevelStatus = 'locked' | 'unlocked' | 'completed';

export interface LevelCatalogItem {
  id: string;
  order: number;
  name: string;
  status: LevelStatus;
}
