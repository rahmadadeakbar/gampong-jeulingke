import Dexie, { type Table } from 'dexie';

export interface LocalDataBerita {
  id: string | number;
  title?: string;
  slug?: string;
  content?: string;
  gambar?: string;
  created_at?: string;
  [key: string]: any;
}

export class BeritaDexieDB extends Dexie {
  local_data_berita!: Table<LocalDataBerita, string | number>;

  constructor() {
    super('local_data_berita');
    this.version(1).stores({
      local_data_berita: 'id, title, slug, created_at',
    });
  }
}

export const beritaDb = typeof window !== 'undefined' ? new BeritaDexieDB() : null;
