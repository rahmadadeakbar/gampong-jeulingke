import { supabaseAdmin } from "@/lib/supabase/admin";

export class ProfileRepository {
  /**
   * Insert ke jlke_penduduk secara langsung (bypass RLS)
   */
  static async createSpecialPenduduk(payload: { nama: string, nik: string }) {
    const { data, error } = await supabaseAdmin
      .from('jlke_penduduk')
      .insert(payload)
      .select('id')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Insert ke jlke_staff secara langsung (bypass RLS)
   */
  static async createSpecialStaff(payload: { nama: string, jabatan: string, nip: string }) {
    const { data, error } = await supabaseAdmin
      .from('jlke_staff')
      .insert(payload)
      .select('id')
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Insert ke jlke_profiles secara langsung (bypass RLS)
   */
  static async createSpecialProfile(payload: any) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Mengambil profile berdasarkan ID profil langsung (bypass RLS)
   */
  static async getSpecialProfileById(id: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*, jlke_penduduk(nama, nik), jlke_staff(nama, nip)')
      .eq('id', id)
      .single();
      
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengupdate jlke_profiles secara langsung (bypass RLS)
   */
  static async updateSpecialProfile(id: string, payload: any) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil profile berdasarkan user_id (Bisa dari Server/Client, via Admin)
   */
  static async getProfileByUserId(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil profile berdasarkan user_id dengan relasi penduduk dan staff
   */
  static async getProfileWithRelationsByUserId(userId: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*, jlke_penduduk(*), jlke_staff(*)')
      .eq('user_id', userId)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil profile berdasarkan NIK penduduk (Bisa dari Server/Client, via Admin)
   */
  static async getProfileByNik(nik: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*, jlke_penduduk!inner(*)')
      .eq('jlke_penduduk.nik', nik)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil profile berdasarkan penduduk_id (Bisa dari Server/Client, via Admin)
   */
  static async getProfileByPendudukId(pendudukId: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*')
      .eq('penduduk_id', pendudukId)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil profile berdasarkan staff_id (Bisa dari Server/Client, via Admin)
   */
  static async getProfileByStaffId(staffId: string) {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*')
      .eq('staff_id', staffId)
      .single();
      
    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    return data;
  }
}
