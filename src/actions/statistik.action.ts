"use server";

import { StatistikService } from "@/data/services/statistik.service";

export async function getStatistikDesaAction() {
  try {
    const data = await StatistikService.getStatistikDesa();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getStatistikFrontpageAction() {
  try {
    const data = await StatistikService.getStatistikFrontpage();
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
