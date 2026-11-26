import { ProfileRepository } from '../repository/profile.repository';
import { ProfileRepository as ProfileAdminRepository } from '../repository/profile-repository';
import { AuthRepository } from '../repository/auth-repository';
import { DusunRepository } from '../repository/dusun.repository';

export class ProfileService {
  /**
   * Mengambil dan memformat data semua profil
   */
  static async fetchProfiles() {
    const [data, dusunList] = await Promise.all([
      ProfileRepository.getAllProfiles(),
      DusunRepository.getAllDusun().catch(() => []) // Fallback ke array kosong jika gagal
    ]);

    return data.map((profile: any) => {
      // Cari apakah profil (via penduduk_id) terdaftar sebagai kadus di dusun manapun
      const matchingDusuns = dusunList.filter((d: any) => d.kadus && d.kadus === profile.penduduk_id);
      const isKadus = matchingDusuns.length > 0;
      const kadusDusunIds = matchingDusuns.map((d: any) => d.id);

      return {
        ...profile,
        display_name: profile.jlke_penduduk?.nama || profile.jlke_staff?.nama || profile.email || 'Unknown',
        identity_number: profile.jlke_penduduk?.nik || profile.jlke_staff?.nip || '-',
        isKadus,
        kadusDusunIds,
      };
    });
  }

  /**
   * Mengambil profile berdasarkan user_id dan melampirkan isKadus & kadusDusunIds
   */
  static async getProfileByUserId(userId: string) {
    const profile = await ProfileAdminRepository.getProfileByUserId(userId);
    if (!profile) return null; return profile;
  }

  static async getProfileByUserId2(userId: string) {
    const profile = await ProfileAdminRepository.getProfileWithRelationsByUserId(userId);
    if (!profile) return null;

    let isKadus = false;
    let kadusDusunIds: string[] = [];

    if (profile.penduduk_id) {
      try {
        const dusunList = await DusunRepository.getAllDusun();
        const matchingDusuns = dusunList.filter((d: any) => String(d.kadus) === String(profile.penduduk_id));
        if (matchingDusuns.length > 0) {
          isKadus = true;
          kadusDusunIds = matchingDusuns.map((d: any) => d.id);
        }
      } catch (err) {
        console.error("Failed to fetch dusun info:", err);
      }
    }

    const { jlke_penduduk, jlke_staff, ...restProfile } = profile;

    return {
      ...restProfile,
      penduduk: jlke_penduduk || null,
      staff: jlke_staff || null,
      isKadus,
      kadusDusunIds,
    };
  }

  static async getProfileByEmail2(email: string) {
    const profile = await ProfileAdminRepository.getProfileWithRelationsByEmail(email);
    if (!profile) return null;

    let isKadus = false;
    let kadusDusunIds: string[] = [];

    if (profile.penduduk_id) {
      try {
        const dusunList = await DusunRepository.getAllDusun();
        const matchingDusuns = dusunList.filter((d: any) => String(d.kadus) === String(profile.penduduk_id));
        if (matchingDusuns.length > 0) {
          isKadus = true;
          kadusDusunIds = matchingDusuns.map((d: any) => d.id);
        }
      } catch (err) {
        console.error("Failed to fetch dusun info:", err);
      }
    }

    const { jlke_penduduk, jlke_staff, ...restProfile } = profile;

    return {
      ...restProfile,
      penduduk: jlke_penduduk || null,
      staff: jlke_staff || null,
      isKadus,
      kadusDusunIds,
    };
  }

  /**
   * Mengambil profile berdasarkan NIK penduduk dan melampirkan isKadus & kadusDusunIds
   */
  static async getProfileByNik(nik: string) {
    const profile = await ProfileAdminRepository.getProfileByNik(nik);
    if (!profile) return null; return profile;
  }

  /**
   * Mengambil profile berdasarkan penduduk_id dan melampirkan isKadus & kadusDusunIds
   */
  static async getProfileByPendudukId(pendudukId: string) {
    const profile = await ProfileAdminRepository.getProfileByPendudukId(pendudukId);
    if (!profile) return null; return profile;
  }

  /**
   * Mengambil profile berdasarkan staff_id dan melampirkan isKadus & kadusDusunIds
   */
  static async getProfileByStaffId(staffId: string) {
    const profile = await ProfileAdminRepository.getProfileByStaffId(staffId);
    if (!profile) return null; return profile;
  }

  /**
   * Membuat profil baru beserta relasi penduduk/staf
   */
  static async createProfile(payload: { email: string, role: string, nama: string, photo_url?: string, penduduk_id?: string }) {
    const { email, role, nama, photo_url, penduduk_id } = payload;
    let staffId = null;

    if (role === 'warga') {
      if (!penduduk_id) {
        const dummyNik = `NIK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const newPenduduk = await ProfileAdminRepository.createSpecialPenduduk({ nama, nik: dummyNik });
        payload.penduduk_id = newPenduduk.id;
      }
    } else {
      const dummyNip = `NIP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newStaff = await ProfileAdminRepository.createSpecialStaff({ nama, jabatan: role, nip: dummyNip });
      staffId = newStaff.id;
    }

    const newProfile = await ProfileAdminRepository.createSpecialProfile({
      email,
      role,
      penduduk_id: payload.penduduk_id || penduduk_id || null,
      staff_id: staffId,
      photo_url
    });

    return newProfile;
  }

  /**
   * Update data profil (role, email, penautan NIK) termasuk konversi otomatis dari warga ke staf
   */
  static async updateProfileData(id: string, updates: any) {
    try {
      const currentProfile = await ProfileRepository.getProfileById(id);
      let staffId = currentProfile.staff_id;
      const role = updates.role || currentProfile.role;

      // Jika berubah dari warga ke non-warga dan belum punya staff_id, buat data staff
      if (currentProfile.role === 'warga' && role !== 'warga') {
        if (!staffId) {
          const nama = currentProfile.jlke_penduduk?.nama || updates.email || currentProfile.email || 'Unknown';
          const dummyNip = `NIP-${Math.floor(Math.random() * 1000000)}`;

          const newStaff = await ProfileAdminRepository.createSpecialStaff({ nama, jabatan: role, nip: dummyNip });
          staffId = newStaff.id;
        }
      }

      const { password, ...dbUpdates } = updates;
      
      const payload = { ...dbUpdates, staff_id: staffId };
      await ProfileRepository.updateProfile(id, payload);

      if (password || (updates.email && updates.email !== currentProfile.email)) {
        if (currentProfile.user_id) {
          const authPayload: any = {};
          if (password) authPayload.password = password;
          if (updates.email && updates.email !== currentProfile.email) authPayload.email = updates.email;
          
          await AuthRepository.updateAuthUser(currentProfile.user_id, authPayload);
        }
      }

      return true;
    } catch (err: any) {
      const fs = require('fs');
      const logMessage = `[${new Date().toISOString()}] ERROR in updateProfileData for id ${id}: ${err.message}\nStack: ${err.stack}\nUpdates Payload: ${JSON.stringify(updates)}\n\n`;
      fs.appendFileSync('./basic/audit_trail_error.log', logMessage);
      throw err;
    }
  }

  /**
   * Hapus profil (menghapus auth.users, jlke_profiles, dan jlke_staff tapi mempertahankan jlke_penduduk)
   */
  static async deleteProfile(id: string) {
    const profile = await ProfileRepository.getProfileById(id);
    if (!profile) throw new Error("Profile not found");

    const userId = profile.user_id;
    const staffId = profile.staff_id;

    // 1. Delete jlke_profiles
    await ProfileRepository.deleteProfile(id);

    // 2. Delete auth.users (if it exists)
    if (userId) {
      try {
        await AuthRepository.deleteUser(userId);
      } catch (error) {
        console.error("Gagal menghapus auth.users:", error);
      }
    }

    // 3. Delete jlke_staff (if it exists)
    if (staffId) {
      try {
        await ProfileRepository.deleteStaff(staffId);
      } catch (error) {
        console.error("Gagal menghapus jlke_staff:", error);
      }
    }

    return true;
  }

  /**
   * Upload foto profil (mendukung konversi ke Buffer)
   */
  static async uploadProfilePhoto(id: string, imageBase64: string) {
    // Ekstrak base64 (hilangkan "data:image/jpeg;base64,")
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    if (!base64Data) {
      throw new Error('Invalid Base64 format');
    }
    const inputBuffer = Buffer.from(base64Data, 'base64');

    // Kompresi server-side dengan Sharp jika tersedia (graceful fallback)
    let compressedBuffer: Buffer = inputBuffer;
    let mimeType = 'image/jpeg';
    try {
      const sharp = (await import('sharp')).default;
      compressedBuffer = await sharp(inputBuffer)
        .resize({ width: 400, height: 400, fit: 'cover' })
        .webp({ quality: 80 })
        .toBuffer();
      mimeType = 'image/webp';
    } catch (sharpError) {
      console.warn('[ProfileService.uploadProfilePhoto] Sharp library not available, using raw buffer fallback:', sharpError);
    }

    const fileExt = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `profile-${id}-${Date.now()}.${fileExt}`;

    // Upload ke bucket
    await ProfileRepository.uploadPhoto(fileName, compressedBuffer, mimeType);

    // Ambil URL publik
    const publicUrl = ProfileRepository.getPublicUrl(fileName);

    // Update data profil dengan URL baru
    await ProfileRepository.updateProfile(id, { photo_url: publicUrl });

    return { photo_url: publicUrl };
  }

  /**
   * Melink profil yang sudah ada (orphan) ke auth user baru
   */
  static async linkProfileToNewAuthUser(profileId: string, payload: { email: string, password?: string }) {
    const currentProfile = await ProfileRepository.getProfileById(profileId);
    // Buat Auth user baru
    const newUser = await AuthRepository.createUser({
      email: payload.email,
      password: payload.password,
      email_confirm: true,
      user_metadata: {
        name: currentProfile.jlke_penduduk?.nama || currentProfile.jlke_staff?.nama || currentProfile.email
      }
    });

    // Perbarui profil dengan user_id dari Auth
    await ProfileRepository.updateProfile(profileId, {
      user_id: newUser.id,
      email: payload.email // sinkronisasi email
    });

    return newUser;
  }
}
