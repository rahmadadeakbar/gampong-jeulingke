import Dexie, { type Table } from 'dexie';

export interface LocalStatFasilitas {
  id: string;
  data: any;
  updated_at: string;
}

export class FasilitasDexieDB extends Dexie {
  local_stat_fasilitas!: Table<LocalStatFasilitas, string>;

  constructor() {
    super('local_stat_fasilitas');
    this.version(1).stores({
      local_stat_fasilitas: 'id, updated_at',
    });
  }
}

export const fasilitasDb = typeof window !== 'undefined' ? new FasilitasDexieDB() : null;
