import { createServerClient } from "@/lib/supabase/server";


export class ProfileRepository {
  /**
   * Mengambil semua profil dengan relasi terkait
   */
  static async getAllProfiles() {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .select(`
        *,
        jlke_penduduk ( nik, nama, kk, alamat, gender, is_warga ),
        jlke_staff ( nip, nama, jabatan )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }

  /**
   * Mengambil profil spesifik berdasarkan id
   */
  static async getProfileById(id: string) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .select('*, jlke_penduduk(nama, nik), jlke_staff(nama, nip)')
      .eq('id', id)
      .single();

    if (error) {
      console.error("[ProfileRepository.getProfileById] Error fetching profile id:", id, error);
      throw new Error(`[getProfileById] ${error.message}`);
    }
    return data;
  }

  /**
   * Mengambil profil spesifik berdasarkan nama
   */
  static async getProfileByName(name: string) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .select('*, jlke_penduduk(nama), jlke_staff(nama)')
      // It's a bit tricky to search by name since it's nested, but usually used in seeding
      // A fallback is getting all and filtering, or filtering if name was mirrored.
      // But in seeding we don't have name mirrored. We will just get all and filter in service.
      .limit(1000);
      
    if (error) throw error;
    return data;
  }
  
  static async deleteProfileByNikNip(nik: string, nip: string) {
    const supabase = await createServerClient();
    if (nik) {
      await supabase.from('jlke_penduduk').delete().eq('nik', nik);
    }
    if (nip) {
      await supabase.from('jlke_staff').delete().eq('nip', nip);
    }
  }


  /**
   * Insert ke jlke_penduduk
   */
  static async createPenduduk(payload: { nama: string, nik: string }) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_penduduk')
      .insert(payload)
      .select('id')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Insert ke jlke_staff
   */
  static async createStaff(payload: { nama: string, jabatan: string, nip: string }) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_staff')
      .insert(payload)
      .select('id')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Insert ke jlke_profiles
   */
  static async createProfile(payload: any) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Mengupdate jlke_profiles (role, staff_id, dsb)
   */
  static async updateProfile(id: string, updates: any) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) {
      console.error("[ProfileRepository.updateProfile] Error updating profile id:", id, "updates:", updates, error);
      throw new Error(`[updateProfile] ${error.message}`);
    }
    console.log("[ProfileRepository.updateProfile] Update returned data:", data);
    if (!data || data.length === 0) {
      throw new Error("[updateProfile] Update affected 0 rows. This means RLS blocked the UPDATE or ID is invalid.");
    }
    return data[0];
  }
  
  static async updateProfileByUserId(userId: string, updates: any) {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('jlke_profiles')
      .update(updates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }


  /**
   * Hapus profil
   */
  static async deleteProfile(id: string) {
    const supabase = await createServerClient();
    const { error } = await supabase
      .from('jlke_profiles')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

  /**
   * Hapus data staf
   */
  static async deleteStaff(id: string) {
    const supabase = await createServerClient();
    const { error } = await supabase
      .from('jlke_staff')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return true;
  }

  /**
   * Upload foto profil ke bucket jlke_profile_photos
   */
  static async uploadPhoto(fileName: string, buffer: Buffer, contentType: string) {
    const supabase = await createServerClient();
    const { data, error } = await supabase.storage
      .from('jlke_profile_photos')
      .upload(fileName, buffer, {
        contentType: contentType,
        upsert: true,
      });

    if (error) throw error;
    return data;
  }
  
  /**
   * Mendapatkan public URL untuk sebuah path storage
   */
  static getPublicUrl(path: string) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) return path;
    
    // Hapus awalan / jika ada
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${supabaseUrl}/storage/v1/object/public/jlke_profile_photos/${cleanPath}`;
  }
}
