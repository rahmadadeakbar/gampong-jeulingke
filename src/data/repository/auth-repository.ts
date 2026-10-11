import { supabaseAdmin } from '@/lib/supabase/admin';

export class AuthRepository {
  /**
   * Data master untuk proses Seeding dan Demo Login.
   * Single Source of Truth
   */
  static getSeedUsers() {
    return [
      { email: 'admin@gampongdigital.id', name: 'Akhyar Azni', role: 'administrator', password: 'Admin123!', nip: '198505052015052001' },
      { email: 'operator@jlke.com', name: 'Operator Desa', role: 'operator', password: 'password123', nip: '198505052015052003' },
      { email: 'operator@gampong.id', name: 'Operator Desa', role: 'operator', password: 'Operator123!', nip: '198505052015052002' },
      { email: 'kepala@gampong.id', name: 'Kepala Desa', role: 'kepala-desa', password: 'Kepala123!', nip: '198505052015052007' },
      { email: 'sekretaris@gampong.id', name: 'Sekretaris Desa', role: 'sekretaris-desa', password: 'Sekretaris123!', nip: '198505052015052004' },
      { email: 'keuangan@gampong.id', name: 'Kaur Keuangan', role: 'kaur-keuangan', password: 'Keuangan123!', nip: '198505052015052005' },
      { email: 'layanan@gampong.id', name: 'Petugas Layanan', role: 'petugas-layanan', password: 'Layanan123!', nip: '198505052015052006' },
      { email: 'warga@gampong.id', name: 'Warga Jeulingke', role: 'warga', password: 'Warga123!', nik: '1100112233445566' },
      { email: 'warga@jlke.com', name: 'Warga Jeulingke', role: 'warga', password: 'password123', nik: '1100112233445567' },
    ];
  }


  /**
   * Mengambil semua user dari Supabase Auth
   */
  static async listUsers() {
    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
    if (error) throw error;
    return users;
  }

  /**
   * Mengupdate data user di Supabase Auth (seperti password dan email)
   */
  static async updateAuthUser(uid: string, payload: { password?: string, email?: string }) {
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(uid, payload);
    if (error) throw error;
    return data.user;
  }

  /**
   * Membuat auth user baru
   */
  static async createUser(payload: { email: string; password?: string; user_metadata?: any; email_confirm?: boolean }) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser(payload);
    if (error) throw error;
    return data.user;
  }

  /**
   * Mengupdate data auth user
   */
  static async updateUser(id: string, updates: any) {
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(id, updates);
    if (error) throw error;
    return data.user;
  }

  /**
   * Menghapus auth user secara permanen
   */
  static async deleteUser(id: string) {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) throw error;
    return true;
  }
}
