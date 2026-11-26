import Dexie, { type Table } from 'dexie';

export interface LocalDataSurat {
  id: number;
  nik: string;
  master_id?: number | null;
  masterId?: number | null;
  created?: string | null;
  userId?: string | null;
  dusun?: string | null;
  field?: any;
  level?: number;
  final?: string | null;
  komentar?: string | null;
  nosurat?: string | null;
  created_at?: string;
  updated_id?: string | null;
  update_datetime?: string | null;
  url?: string | null;
  master?: {
    title: string;
    template: string;
  };
  penduduk_detail?: {
    id: string;
  };
  // Properti form snapshot untuk draft (id: 0)
  fieldData?: Record<string, any>;
  fullData?: Record<string, any>;
  fileData?: Record<string, string | null>;
  preservedData?: any;
}

export class GampongDatabase extends Dexie {
  local_data_surat!: Table<LocalDataSurat, number>;

  constructor() {
    super('GampongDigitalDB');
    this.version(1).stores({
      local_data_surat: 'id, nik, master_id, level, synced, updated_id, update_datetime',
    });
    this.version(2).stores({
      local_data_surat: 'id, nik, master_id, level, updated_id, update_datetime',
    });
  }
}

export const db = new GampongDatabase();

export { SuratService, suratService } from './suratService';
