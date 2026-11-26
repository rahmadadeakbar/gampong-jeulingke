import Dexie, { type Table } from 'dexie';

export interface LocalDataDusun {
  id?: string | number;
  nama?: string;
  kadus?: string | null;
  created_at?: string;
  kadus_rel?: any;
  [key: string]: any;
}

export class DusunDexieDB extends Dexie {
  local_data_dusun!: Table<LocalDataDusun, string | number>;

  constructor() {
    super('local_data_dusun');
    this.version(1).stores({
      local_data_dusun: 'id, nama, created_at',
    });
  }
}

export const dusunDb = typeof window !== 'undefined' ? new DusunDexieDB() : null;
