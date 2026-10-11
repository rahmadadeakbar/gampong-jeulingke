import { AuthRepository } from "../repository/auth.repository";
import { AuthRepository as AuthAdminRepository } from "../repository/auth-repository";
import { ProfileRepository } from "../repository/profile-repository";

export class AuthService {
  /**
   * Proses login dan mengembalikan role pengguna
   */
  static async login(email: string, password: string) {
    try {
      const authData = await AuthRepository.login(email, password);
      const profileData = await ProfileRepository.getProfileByUserId(authData.user.id);
      
      return {
        user: authData.user,
        role: profileData?.role,
        profile: profileData
      };
    } catch (error: any) {
      console.error("[AuthService.login] Error:", error);
      throw new Error(error.message || "Gagal melakukan login");
    }
  }

  /**
   * Melakukan logout pengguna
   */
  static async logout() {
    try {
      await AuthRepository.logout();
    } catch (error: any) {
      console.error("[AuthService.logout] Error:", error);
      throw new Error(error.message || "Gagal melakukan logout");
    }
  }

  /**
   * Mengambil sesi saat ini
   */
  static async getCurrentSession() {
    return await AuthRepository.getSession();
  }

  /**
   * Mengambil user saat ini
   */
  static async getCurrentUser() {
    return await AuthRepository.getUser();
  }

  /**
   * Mengambil profil lengkap user yang sedang aktif
   */
  static async getCurrentProfile() {
    const { user } = await this.getCurrentUser();
    if (!user) return null;
    
    return await ProfileRepository.getProfileByUserId(user.id);
  }
}
