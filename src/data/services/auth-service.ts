import { AuthRepository } from '../repository/auth-repository';
import { ProfileRepository } from '../repository/profile.repository';
import { ProfileRepository as ProfileAdminRepository } from '../repository/profile-repository';
import { supabaseAdmin } from '@/lib/supabase/admin';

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

    // 2. Create / Link Penduduk / Staff (Idempotent)
    let pendudukId = null;
    let staffId = null;

    if (role === 'warga') {
      const dummyNik = nik || `NIK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const existingPenduduk = await ProfileAdminRepository.findSpecialPendudukByNik(dummyNik);
      if (existingPenduduk) {
        pendudukId = existingPenduduk.id;
      } else {
        const newPenduduk = await ProfileAdminRepository.createSpecialPenduduk({ nama: name, nik: dummyNik });
        pendudukId = newPenduduk.id;
      }
    } else {
      const dummyNip = nip || `NIP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const existingStaff = await ProfileAdminRepository.findSpecialStaffByNip(dummyNip);
      if (existingStaff) {
        await ProfileAdminRepository.updateSpecialStaff(existingStaff.id, { nama: name, jabatan: role });
        staffId = existingStaff.id;
      } else {
        const newStaff = await ProfileAdminRepository.createSpecialStaff({ nama: name, jabatan: role, nip: dummyNip });
        staffId = newStaff.id;
      }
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
   * Menghapus Auth user secara penuh beserta sinkronisasi relasi (profiles & staff)
   * Mengikuti aturan arsitektur data gampong: jlke_penduduk dipertahankan tetap utuh
   */
  static async removeUser(id: string) {
    if (!id) throw new Error("ID pengguna wajib disertakan");

    // 1. Ambil data profil terkait berdasarkan user_id
    let profile: any = null;
    try {
      profile = await ProfileAdminRepository.getProfileByUserId(id);
    } catch (err: any) {
      console.warn(`[AuthService.removeUser] Profil tidak ditemukan untuk user_id: ${id}`, err.message);
    }

    // 2. Netralkan relasi surat di jlke_data_surat (created dan updated_id)
    try {
      await supabaseAdmin
        .from('jlke_data_surat')
        .update({ created: null })
        .eq('created', id);
      await supabaseAdmin
        .from('jlke_data_surat')
        .update({ updated_id: null })
        .eq('updated_id', id);
    } catch (e: any) {
      console.warn("[AuthService.removeUser] Gagal menetralkan jlke_data_surat:", e.message);
    }

    // 3. Hapus entitas profil di jlke_profiles
    try {
      await ProfileAdminRepository.deleteSpecialProfileByUserId(id);
    } catch (e: any) {
      console.warn("[AuthService.removeUser] Gagal menghapus profil via user_id:", e.message);
    }

    // 4. Jika profil berelasi dengan staff (non-warga), hapus entitas di jlke_staff
    if (profile?.staff_id) {
      try {
        await ProfileAdminRepository.deleteSpecialStaff(profile.staff_id);
      } catch (e: any) {
        console.warn("[AuthService.removeUser] Gagal menghapus staff:", e.message);
      }
    }

    // 5. Hapus akun pengguna di auth.users (Single Source of Truth)
    return await AuthRepository.deleteUser(id);
  }

  /**
   * Melakukan Seeding Data (Idempotent & Selektif)
   * 1. Hapus semua public.jlke_profiles dan auth.users kecuali yang memiliki NIP/NIK
   * 2. Sesuaikan data seed dengan public.jlke_profiles yang tertinggal (hanya update data yang sudah ada)
   */
  static async seedDummyData(usersToSeed?: any[]) {
    const dummyUsers = usersToSeed || AuthRepository.getSeedUsers();
    const results = [];

    // =========================================================================
    // TAHAP 1: BERSIHKAN public.jlke_profiles & auth.users KECUALI MEMILIKI NIP/NIK
    // =========================================================================
    const allProfiles = await ProfileAdminRepository.getAllProfilesWithRelations();
    const retainedProfiles: any[] = [];
    const profilesToDelete: any[] = [];

    const getStaff = (p: any) => Array.isArray(p.jlke_staff) ? p.jlke_staff[0] : p.jlke_staff;
    const getPenduduk = (p: any) => Array.isArray(p.jlke_penduduk) ? p.jlke_penduduk[0] : p.jlke_penduduk;

    for (const p of allProfiles) {
      const staff = getStaff(p);
      const penduduk = getPenduduk(p);
      const hasNip = Boolean(p.staff_id && staff?.nip);
      const hasNik = Boolean(p.penduduk_id && penduduk?.nik);

      if (hasNip || hasNik) {
        retainedProfiles.push(p);
      } else {
        profilesToDelete.push(p);
      }
    }

    // Hapus profil yang TIDAK memiliki NIP/NIK
    for (const p of profilesToDelete) {
      try {
        await ProfileAdminRepository.deleteSpecialProfile(p.id);
        if (p.user_id) {
          await AuthRepository.deleteUser(p.user_id);
        }
      } catch (err: any) {
        console.warn(`[seedDummyData] Gagal menghapus profil non-nip/nik (id: ${p.id}):`, err.message);
      }
    }

    // Ambil auth.users dan hapus user yang tidak terhubung ke retainedProfiles
    let authUsers: any[] = [];
    try {
      authUsers = await AuthRepository.listUsers();
      const retainedUserIds = new Set(retainedProfiles.map(p => p.user_id).filter(Boolean));

      for (const u of authUsers) {
        if (!retainedUserIds.has(u.id)) {
          try {
            await AuthRepository.deleteUser(u.id);
          } catch (err: any) {
            console.warn(`[seedDummyData] Gagal menghapus orphan auth user ${u.email}:`, err.message);
          }
        }
      }
      authUsers = await AuthRepository.listUsers();
    } catch (err: any) {
      console.warn("[seedDummyData] Gagal mengambil/membersihkan auth users:", err.message);
    }

    // =========================================================================
    // TAHAP 2: SESUAIKAN DATA SEED DENGAN PROFIL YANG TERTINGGAL (HANYA UPDATE)
    // =========================================================================
    for (const user of dummyUsers) {
      try {
        let matchedProfile: any = null;

        // 1. Cocokkan berdasarkan NIP (staf)
        if (user.nip) {
          matchedProfile = retainedProfiles.find(p => getStaff(p)?.nip === user.nip);
        }

        // 2. Cocokkan berdasarkan NIK (warga)
        if (!matchedProfile && user.nik) {
          matchedProfile = retainedProfiles.find(p => getPenduduk(p)?.nik === user.nik);
        }

        // 3. Cocokkan berdasarkan Email
        if (!matchedProfile && user.email) {
          matchedProfile = retainedProfiles.find(p => p.email === user.email);
        }

        // 4. Cocokkan berdasarkan Nama Staf / Penduduk & Role
        if (!matchedProfile && user.name) {
          matchedProfile = retainedProfiles.find(p => 
            p.role === user.role && 
            (getStaff(p)?.nama === user.name || getPenduduk(p)?.nama === user.name)
          );
        }

        // 5. Fallback pencocokan role jika profil dengan role tersebut tunggal
        if (!matchedProfile && user.role) {
          const sameRoleProfiles = retainedProfiles.filter(p => p.role === user.role);
          if (sameRoleProfiles.length === 1) {
            matchedProfile = sameRoleProfiles[0];
          }
        }

        if (matchedProfile) {
          // Hanya update data yang sudah ada
          let authUserId = matchedProfile.user_id;

          // Hapus auth user lain jika ada konflik email
          const conflictUser = authUsers.find(u => u.email === user.email && u.id !== authUserId);
          if (conflictUser) {
            try {
              await AuthRepository.deleteUser(conflictUser.id);
            } catch (e: any) {}
          }

          // Update atau buat auth user
          let authUserUpdated = false;
          if (authUserId) {
            try {
              await AuthRepository.updateUser(authUserId, {
                email: user.email,
                password: user.password,
                email_confirm: true,
                user_metadata: { name: user.name }
              });
              authUserUpdated = true;
            } catch (err: any) {
              console.warn(`[seedDummyData] Gagal update auth user ${authUserId}, akan buat baru:`, err.message);
            }
          }

          if (!authUserUpdated) {
            const newAuth = await AuthRepository.createUser({
              email: user.email,
              password: user.password,
              email_confirm: true,
              user_metadata: { name: user.name }
            });
            authUserId = newAuth.id;
          }

          // Update data jlke_profiles
          await ProfileAdminRepository.updateSpecialProfile(matchedProfile.id, {
            user_id: authUserId,
            email: user.email,
            role: user.role
          });

          // Update data staf atau penduduk jika terkait
          if (matchedProfile.staff_id) {
            await ProfileAdminRepository.updateSpecialStaff(matchedProfile.staff_id, {
              nama: user.name,
              jabatan: user.role
            });
          }
          if (matchedProfile.penduduk_id) {
            await ProfileAdminRepository.updateSpecialPenduduk(matchedProfile.penduduk_id, {
              nama: user.name
            });
          }

          results.push({ email: user.email, status: 'success' });
        } else {
          // Fallback jika belum ada profil sama sekali (inisialisasi awal)
          await this.provisionUser({
            email: user.email,
            password: user.password,
            name: user.name,
            role: user.role,
            nik: user.nik,
            nip: user.nip
          });
          results.push({ email: user.email, status: 'success' });
        }
      } catch (err: any) {
        console.error(`[seedDummyData] Gagal seed ${user.email}:`, err.message);
        results.push({ email: user.email, status: 'failed', error: err.message });
      }
    }
    
    return results;
  }
}
