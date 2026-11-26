import Dexie, { type Table } from 'dexie';

export interface LocalStatDesa {
  id: string;
  data: any;
  updated_at: string;
}

export class StatDesaDexieDB extends Dexie {
  local_stat_desa!: Table<LocalStatDesa, string>;

  constructor() {
    super('local_stat_desa');
    this.version(1).stores({
      local_stat_desa: 'id, updated_at',
    });
  }
}

export const statDb = typeof window !== 'undefined' ? new StatDesaDexieDB() : null;
