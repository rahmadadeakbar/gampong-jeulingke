import Dexie, { type Table } from 'dexie';

export interface LocalDataLayanan {
  id: string | number;
  title?: string;
  description?: string;
  gambar?: string;
  link?: string;
  created_at?: string;
  [key: string]: any;
}

export class LayananDexieDB extends Dexie {
  local_data_layanan!: Table<LocalDataLayanan, string | number>;

  constructor() {
    super('local_data_layanan');
    this.version(1).stores({
      local_data_layanan: 'id, title, created_at',
    });
  }
}

export const layananDb = typeof window !== 'undefined' ? new LayananDexieDB() : null;
