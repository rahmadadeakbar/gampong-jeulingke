import Dexie, { type Table } from 'dexie';

export interface LocalSliderImage {
  id?: number;
  image: string;
  title: string;
  category: string;
  source: 'galeri' | 'berita';
  created_at: string;
}

export class SliderDexieDB extends Dexie {
  local_slider_image!: Table<LocalSliderImage, number>;

  constructor() {
    super('local_slider_image');
    this.version(1).stores({
      local_slider_image: '++id, title, category, source, created_at'
    });
  }
}

export const sliderDb = typeof window !== 'undefined' ? new SliderDexieDB() : null;
