import Dexie, { type Table } from 'dexie';

export interface LocalDataPejabat {
  id: string | number;
  slug?: string;
  title?: string;
  value?: string;
  photo?: string | null;
  urut?: number;
  [key: string]: any;
}

export class PejabatDexieDB extends Dexie {
  local_data_pejabat!: Table<LocalDataPejabat, string | number>;

  constructor() {
    super('local_data_pejabat');
    this.version(1).stores({
      local_data_pejabat: 'id, slug, urut, title',
    });
  }
}

export const pejabatDb = typeof window !== 'undefined' ? new PejabatDexieDB() : null;
