"use server";

import { PendudukService } from "@/data/services/penduduk.service";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getPendudukPaginatedAction(
  page: number,
  limit: number,
  searchQuery: string = '',
  dusunFilter: string = 'all',
  kategoriFilter: string = 'all'
) {
  try {
    const result = await PendudukService.getPendudukPaginated(page, limit, searchQuery, dusunFilter, kategoriFilter);
    return { success: true, data: result.data, count: result.count };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function downloadTemplatePendudukAction() {
  try {
    // Ambil 5 data sampel
    const result = await PendudukService.getPendudukPaginated(1, 5, '', 'all');
    return { success: true, data: result.data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPendudukByNikAction(nik: string) {
  try {
    const data = await PendudukService.getPendudukByNik(nik);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getPendudukByIdAction(id: string) {
  try {
    const data = await PendudukService.getPendudukById(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function savePendudukAction(payload: any) {
  try {
    const data = await PendudukService.savePenduduk(payload);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function togglePendudukFlagAction(id: string, field: 'pnydng_cct' | 'is_miskin', value: number) {
  try {
    const data = await PendudukService.updatePendudukFlag(id, field, value);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function uploadBulkPendudukAction(payload: any[]) {
  try {
    const { createServerClient } = await import('@/lib/supabase/server');
    const supabase = await createServerClient();
    
    // Verifikasi Auth & Role
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    
    const { data: profile } = await supabase.from('jlke_profiles').select('role').eq('user_id', user.id).single();
    if (!profile || !['administrator', 'operator'].includes(profile.role)) {
      throw new Error("Forbidden: Anda tidak memiliki akses untuk aksi ini");
    }

    const newDusunCache = new Map<string, string>();

    // Pra-pemrosesan payload untuk mencari dan membuat Dusun yang belum ada
    for (const item of payload) {
      if (!item.dusun && item.dusun_name_raw) {
        const rawName = item.dusun_name_raw.trim();
        const rawNameLower = rawName.toLowerCase();
        
        // Cek cache lokal dulu (menghindari duplikasi insert dusun yang sama berulang kali)
        if (newDusunCache.has(rawNameLower)) {
          item.dusun = newDusunCache.get(rawNameLower);
        } else {
          // Cari di database (case-insensitive) menggunakan ilike
          const { data: existingDusun, error: searchError } = await supabaseAdmin
            .from('jlke_dusun')
            .select('id, nama')
            .ilike('nama', `%${rawName}%`)
            .limit(1)
            .maybeSingle();

          if (existingDusun && !searchError) {
            item.dusun = existingDusun.id;
            newDusunCache.set(rawNameLower, existingDusun.id);
          } else {
            // Jika benar-benar tidak ada, buat Dusun baru
            const { data: newDusun, error: insertError } = await supabaseAdmin
              .from('jlke_dusun')
              .insert({ nama: rawName })
              .select('id')
              .single();

            if (newDusun && !insertError) {
              item.dusun = newDusun.id;
              newDusunCache.set(rawNameLower, newDusun.id);
            }
          }
        }
      }
      
      // Hapus properti sementara sebelum masuk ke database utama (jlke_penduduk)
      delete item.dusun_name_raw;
    }

    const data = await PendudukService.saveBulkPenduduk(payload);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deletePendudukAction(id: string | number) {
  try {
    const data = await PendudukService.deletePenduduk(id);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
