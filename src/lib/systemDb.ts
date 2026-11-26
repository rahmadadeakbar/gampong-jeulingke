import Dexie, { type Table } from 'dexie';

export interface LocalDataSystem {
  id: string;
  data: Record<string, any>;
  updated_at: string;
}

export class SystemDexieDB extends Dexie {
  local_data_system!: Table<LocalDataSystem, string>;

  constructor() {
    super('local_data_system');
    this.version(1).stores({
      local_data_system: 'id, updated_at',
    });
  }
}

export const systemDb = typeof window !== 'undefined' ? new SystemDexieDB() : null;
