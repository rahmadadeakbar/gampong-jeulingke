import { SliderRepository } from "../repository/slider.repository";

export class SliderService {
  static async getSliderImages(limit: number = 10) {
    const rawData = await SliderRepository.getSliderImages(limit);
    // Resolve Next.js serialization by parsing/stringifying
    return JSON.parse(JSON.stringify(rawData));
  }
}
