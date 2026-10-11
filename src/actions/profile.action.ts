'use server';

import { supabaseAdmin } from "@/lib/supabase/admin";
import { AuthService } from "@/data/services/auth-service";

export async function getPendudukProfileAction(pendudukId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*')
      .eq('penduduk_id', pendudukId)
      .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found, which is fine
      throw error;
    }
    
    return { success: true, data: data || null };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAllProfilesAction() {
  try {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select(`
        *,
        penduduk:jlke_penduduk(nama, nik),
        staff:jlke_staff(nama)
      `)
      .order('created_at', { ascending: false });
    
    if (error) {
      throw error;
    }
    
    return { success: true, data: data || [] };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function setPendudukAuthAction(pendudukId: string, email: string, password: string, name: string) {
  try {
    // We use provisionUser from AuthService but wait, provisionUser also creates the penduduk profile.
    // Let's create a specific function for setting auth to an EXISTING penduduk in AuthService or directly here.
    
    // 1. Create Auth User
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name }
    });

    if (authError) throw authError;

    // 2. Create jlke_profiles
    const { error: profileError } = await supabaseAdmin
      .from('jlke_profiles')
      .insert([
        {
          user_id: authData.user.id,
          email,
          role: 'warga',
          penduduk_id: pendudukId
        }
      ]);

    if (profileError) {
      // Rollback auth user creation if profile fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw profileError;
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function resetPendudukPasswordAction(userId: string, newPassword: string) {
  try {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: newPassword
    });

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
