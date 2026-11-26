import Dexie, { type Table } from 'dexie';

export interface LocalStatQuality {
  id: string | number;
  title?: string;
  image?: string;
  quality?: number;
  jlke_assets_categories?: any;
  [key: string]: any;
}

export class QualityDexieDB extends Dexie {
  local_stat_quality!: Table<LocalStatQuality, string | number>;

  constructor() {
    super('local_stat_quality');
    this.version(1).stores({
      local_stat_quality: 'id, quality, title',
    });
  }
}

export const qualityDb = typeof window !== 'undefined' ? new QualityDexieDB() : null;
