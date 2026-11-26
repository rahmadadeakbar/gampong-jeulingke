import Dexie, { type Table } from 'dexie';

export interface LocalMasterSurat2 {
  id: number;
  kode?: string;
  title?: string;
  description?: string;
  header?: string;
  keterangan?: string;
  field?: any;
  full?: any;
  file?: any;
  set_gender?: number;
  is_warga?: boolean;
  is_miskin?: boolean;
  flag_aktif?: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export class MasterSurat2DexieDB extends Dexie {
  local_master_surat2!: Table<LocalMasterSurat2, number>;

  constructor() {
    super('local_master_surat2');
    this.version(1).stores({
      local_master_surat2: 'id, kode, title',
    });
  }
}

export const masterSurat2Db = typeof window !== 'undefined' ? new MasterSurat2DexieDB() : null;
export const masterSuratDb = masterSurat2Db;
