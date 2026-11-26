import Dexie, { type Table } from 'dexie';

export interface LocalDataProfile {
  id?: string | number;
  slug?: string;
  title?: string;
  value?: string;
  image?: string | null;
  updated_at?: string;
  [key: string]: any;
}

export class ProfileDexieDB extends Dexie {
  local_data_profile!: Table<LocalDataProfile, string | number>;

  constructor() {
    super('local_data_profile');
    this.version(1).stores({
      local_data_profile: 'id, slug, updated_at',
    });
  }
}

export const profileDb = typeof window !== 'undefined' ? new ProfileDexieDB() : null;
