"use server";

import { SliderService } from "@/data/services/slider.service";

export async function getSliderImagesAction(limit: number = 10) {
  try {
    const data = await SliderService.getSliderImages(limit);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
