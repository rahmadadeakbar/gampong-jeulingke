import { AuthRepository } from '../repository/auth-repository';
import { ProfileRepository } from '../repository/profile.repository';
import { ProfileRepository as ProfileAdminRepository } from '../repository/profile-repository';

export class AuthService {
  /**
   * Mendapatkan semua user dari Auth
   */
  static async getAllUsers() {
    return await AuthRepository.listUsers();
  }

  /**
   * Mendapatkan daftar akun dummy (mock data) untuk dikonsumsi UI Login Server Component
   */
  static getDummyAccounts() {
    return AuthRepository.getSeedUsers();
  }

  /**
   * Menyediakan (Provision) user baru ke Auth dan juga Profile
   */
  static async provisionUser(payload: { email: string; password?: string; name: string; role: string; nik?: string; nip?: string }) {
    const { email, password, name, role, nik, nip } = payload;
    
    // 1. Create Auth User
    const authUser = await AuthRepository.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name }
    });

    // 2. Create Penduduk / Staff
    let pendudukId = null;
    let staffId = null;

    if (role === 'warga') {
      const dummyNik = nik || `NIK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newPenduduk = await ProfileAdminRepository.createSpecialPenduduk({ nama: name, nik: dummyNik });
      pendudukId = newPenduduk.id;
    } else {
      const dummyNip = nip || `NIP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newStaff = await ProfileAdminRepository.createSpecialStaff({ nama: name, jabatan: role, nip: dummyNip });
      staffId = newStaff.id;
    }

    // 3. Create Profile Linked to Auth
    const newProfile = await ProfileAdminRepository.createSpecialProfile({
      user_id: authUser.id,
      email: email,
      role: role,
      penduduk_id: pendudukId,
      staff_id: staffId
    });

    return { user: authUser, profile: newProfile };
  }

  /**
   * Mengupdate Auth user (dan sinkronisasi email ke profil)
   */
  static async editUser(id: string, payload: { email: string; password?: string; name: string }) {
    const { email, password, name } = payload;
    const updates: any = { email, user_metadata: { name } };
    if (password) updates.password = password;

    const updatedUser = await AuthRepository.updateUser(id, updates);
    
    // Sync email to profile if it exists
    await ProfileRepository.updateProfileByUserId(id, { email });

    return updatedUser;
  }

  /**
   * Menghapus Auth user secara penuh
   */
  static async removeUser(id: string) {
    // Hapus auth user. Jika relasi ON DELETE CASCADE terpasang di profile, 
    // profile juga akan ikut terhapus.
    return await AuthRepository.deleteUser(id);
  }

  /**
   * Melakukan Seeding Data (Idempotent)
   */
  static async seedDummyData(usersToSeed?: any[]) {
    const dummyUsers = usersToSeed || AuthRepository.getSeedUsers();
    const results = [];

    for (const user of dummyUsers) {
      try {
        // Hapus orphan profil atau user lama yang email/nama-nya sama
        // 1. Bersihkan Auth
        const existingAuthUsers = await AuthRepository.listUsers();
        const existingAuth = existingAuthUsers.find(u => u.email === user.email);
        if (existingAuth) {
          await AuthRepository.deleteUser(existingAuth.id);
        }
        
        // 2. Bersihkan yatim profil berdasarkan nama
        const profiles = await ProfileRepository.getProfileByName(user.name);
        const orphanProfiles = profiles.filter((p: any) => p.email === user.email);
        for (const orphan of orphanProfiles) {
           await ProfileRepository.deleteProfile(orphan.id);
        }

        // 3. Hapus dummy NIK/NIP jika tersisa
        await ProfileRepository.deleteProfileByNikNip(user.nik, user.nip);

        // Provision data bersih
        const res = await this.provisionUser({
          email: user.email,
          password: user.password,
          name: user.name,
          role: user.role,
          nik: user.nik,
          nip: user.nip
        });
        
        results.push({ email: user.email, status: 'success' });
      } catch (err: any) {
        results.push({ email: user.email, status: 'failed', error: err.message });
      }
    }
    
    return results;
  }
}
