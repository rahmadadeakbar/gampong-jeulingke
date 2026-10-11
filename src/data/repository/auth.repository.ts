import { createServerClient } from "@/lib/supabase/server";

export class AuthRepository {
  /**
   * Login pengguna (Server Side via Action)
   */
  static async login(email: string, password: string) {
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Logout pengguna (Server Side via Action)
   */
  static async logout() {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }

  /**
   * Mengambil session pengguna yang sedang aktif (Server Side)
   */
  static async getSession() {
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Mengambil user pengguna yang sedang aktif (Server Side)
   */
  static async getUser() {
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) throw new Error(error.message);
    return data;
  }
}
