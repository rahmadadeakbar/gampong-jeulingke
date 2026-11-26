'use server';

import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getPendudukProfileAction(pendudukId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select('*')
      .eq('penduduk_id', pendudukId)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      throw error;
    }
    
    return { success: true, data: data || null };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAllProfilesAction() {
  try {
    const { data: profiles, error } = await supabaseAdmin
      .from('jlke_profiles')
      .select(`
        *,
        penduduk:jlke_penduduk(id, nama, nik, alamat, dusun, gender),
        staff:jlke_staff(id, nama)
      `)
      .order('created_at', { ascending: false });
    
    if (error) {
      throw error;
    }
    
    const list = profiles || [];

    // 1. Sinkronisasi Data Penduduk: Cari profil yang belum memiliki relasi penduduk tapi emailnya mengandung NIK (16 digit)
    const unlinkedProfiles = list.filter((p: any) => {
      if (p.penduduk && p.penduduk.nama && p.penduduk.nik) return false;
      const emailUsername = p.email ? p.email.split('@')[0] : '';
      return /^\d{16}$/.test(emailUsername);
    });

    if (unlinkedProfiles.length > 0) {
      const niksToSearch = Array.from(new Set(unlinkedProfiles.map((p: any) => p.email.split('@')[0])));
      
      const { data: matchedPenduduk } = await supabaseAdmin
        .from('jlke_penduduk')
        .select('id, nama, nik, alamat, dusun, gender')
        .in('nik', niksToSearch);

      if (matchedPenduduk && matchedPenduduk.length > 0) {
        const pendudukMapByNik = new Map<string, any>();
        matchedPenduduk.forEach((pen: any) => pendudukMapByNik.set(pen.nik, pen));

        // Tautkan data penduduk ke objek profile dan update database di latar belakang
        for (const p of list) {
          if (!p.penduduk || !p.penduduk.nama) {
            const emailNik = p.email ? p.email.split('@')[0] : '';
            const found = pendudukMapByNik.get(emailNik);
            if (found) {
              p.penduduk = found;
              p.penduduk_id = found.id;

              // Auto-heal update ke jlke_profiles agar permanen
              Promise.resolve(
                supabaseAdmin
                  .from('jlke_profiles')
                  .update({ penduduk_id: found.id })
                  .eq('id', p.id)
              ).catch((err: any) => console.warn('[getAllProfilesAction] Auto-sync penduduk_id warning:', err));
            }
          }
        }
      }
    }

    // 2. Sinkronisasi Nama Pejabat / Perangkat Desa jika role bukan warga dan belum memiliki nama staff
    const hasUnresolvedStaff = list.some((p: any) => !p.penduduk && (!p.staff || !p.staff.nama) && p.role !== 'warga');
    if (hasUnresolvedStaff) {
      try {
        const { data: pejabatList } = await supabaseAdmin.from('jlke_pejabat').select('slug, value, title');
        if (pejabatList && pejabatList.length > 0) {
          const pejabatBySlug = new Map<string, string>();
          pejabatList.forEach((pj: any) => {
            if (pj.slug && pj.value) pejabatBySlug.set(pj.slug.toLowerCase(), pj.value);
          });

          for (const p of list) {
            if (!p.penduduk && (!p.staff || !p.staff.nama) && p.role !== 'warga') {
              const roleKey = (p.role || '').toLowerCase();
              let matchedName = pejabatBySlug.get(roleKey);
              if (!matchedName) {
                if (roleKey === 'kepala-desa' || roleKey === 'keuchik') matchedName = pejabatBySlug.get('keuchik');
                else if (roleKey === 'sekretaris-desa' || roleKey === 'sekdes') matchedName = pejabatBySlug.get('sekretaris');
                else if (roleKey === 'kaur-keuangan') matchedName = pejabatBySlug.get('kaur-keuangan');
              }
              if (matchedName) {
                p.staff = { nama: matchedName };
              }
            }
          }
        }
      } catch (e) {
        console.warn('[getAllProfilesAction] Pejabat sync error:', e);
      }
    }

    return { success: true, data: list };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function setPendudukAuthAction(pendudukId: string, email: string, password: string, name: string) {
  try {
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

export async function createProfileAction(payload: {
  nama: string;
  email: string;
  role: string;
  password?: string;
  penduduk_id?: string | null;
}) {
  try {
    let userId: string | null = null;

    if (payload.password) {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: payload.email,
        password: payload.password,
        email_confirm: true,
        user_metadata: { name: payload.nama },
      });

      if (authError) throw authError;
      userId = authData.user.id;
    }

    const { data, error: profileError } = await supabaseAdmin
      .from('jlke_profiles')
      .insert([
        {
          user_id: userId,
          email: payload.email,
          role: payload.role || 'warga',
          penduduk_id: payload.penduduk_id || null,
        },
      ])
      .select()
      .single();

    if (profileError) {
      if (userId) await supabaseAdmin.auth.admin.deleteUser(userId);
      throw profileError;
    }

    return { success: true, profile: data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateProfileAction(payload: {
  id: string;
  role?: string;
  email?: string;
  penduduk_id?: string | null;
  password?: string;
}) {
  try {
    const { data: profile, error: getErr } = await supabaseAdmin
      .from('jlke_profiles')
      .select('id, user_id, email')
      .eq('id', payload.id)
      .single();

    if (getErr || !profile) throw new Error(getErr?.message || 'Profil tidak ditemukan');

    const updateData: any = {};
    if (payload.role) updateData.role = payload.role;
    if (payload.email) updateData.email = payload.email;
    if (payload.penduduk_id !== undefined) updateData.penduduk_id = payload.penduduk_id;
    updateData.updated_at = new Date().toISOString();

    const { error: updateErr } = await supabaseAdmin
      .from('jlke_profiles')
      .update(updateData)
      .eq('id', payload.id);

    if (updateErr) throw updateErr;

    // Jika ada update password atau email untuk auth user
    if (profile.user_id && (payload.password || payload.email)) {
      const authUpdates: any = {};
      if (payload.password) authUpdates.password = payload.password;
      if (payload.email) authUpdates.email = payload.email;

      await supabaseAdmin.auth.admin.updateUserById(profile.user_id, authUpdates);
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteProfileAction(profileId: string) {
  try {
    const { data: profile } = await supabaseAdmin
      .from('jlke_profiles')
      .select('id, user_id')
      .eq('id', profileId)
      .single();

    if (profile?.user_id) {
      await supabaseAdmin.auth.admin.deleteUser(profile.user_id).catch(() => {});
    }

    const { error } = await supabaseAdmin
      .from('jlke_profiles')
      .delete()
      .eq('id', profileId);

    if (error) throw error;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function syncAllProfilesWithPendudukAction() {
  try {
    const { data: profiles, error: pErr } = await supabaseAdmin
      .from('jlke_profiles')
      .select('id, email, role, penduduk_id')
      .is('penduduk_id', null);

    if (pErr) throw pErr;

    let syncedCount = 0;
    if (profiles && profiles.length > 0) {
      const nikProfiles = profiles.filter((p: any) => p.email && /^\d{16}/.test(p.email.split('@')[0]));

      if (nikProfiles.length > 0) {
        const nikList = nikProfiles.map((p: any) => p.email.split('@')[0]);
        const { data: pendudukList, error: penErr } = await supabaseAdmin
          .from('jlke_penduduk')
          .select('id, nik, nama')
          .in('nik', nikList);

        if (!penErr && pendudukList && pendudukList.length > 0) {
          const map = new Map<string, any>();
          pendudukList.forEach((pen: any) => map.set(pen.nik, pen));

          for (const p of nikProfiles) {
            const nik = p.email.split('@')[0];
            const found = map.get(nik);
            if (found) {
              await supabaseAdmin
                .from('jlke_profiles')
                .update({ penduduk_id: found.id })
                .eq('id', p.id);
              syncedCount++;
            }
          }
        }
      }
    }

    return { success: true, syncedCount };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
