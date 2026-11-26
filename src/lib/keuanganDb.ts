import Dexie, { type Table } from 'dexie';

export interface LocalDataKeuangan {
  id: string | number;
  seri?: string;
  title?: string;
  description?: string;
  file?: string;
  created_at?: string;
  [key: string]: any;
}

export class KeuanganDexieDB extends Dexie {
  local_data_keuangan!: Table<LocalDataKeuangan, string | number>;

  constructor() {
    super('local_data_keuangan');
    this.version(1).stores({
      local_data_keuangan: 'id, seri, title, created_at',
    });
  }
}

export const keuanganDb = typeof window !== 'undefined' ? new KeuanganDexieDB() : null;
