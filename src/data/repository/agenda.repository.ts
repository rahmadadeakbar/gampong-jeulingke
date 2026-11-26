import { createServerClient } from "@/lib/supabase/server";

export class AgendaRepository {
  /**
   * Mengambil semua agenda dari database
   */
  static async getAllAgenda() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    // Normalisasi status dan is_published
    return (data || []).map((item: any) => {
      const isUnpublished =
        item.is_published === false ||
        item.status === 'unpublished' ||
        item.status === 'internal' ||
        (typeof item.deskripsi === 'string' && item.deskripsi.includes('[AGENDA_STATUS:unpublished]'));

      return {
        ...item,
        is_published: !isUnpublished,
        status: isUnpublished ? 'unpublished' : (item.status || 'published'),
      };
    });
  }

  /**
   * Mengambil satu agenda berdasarkan uid
   */
  static async getAgendaByUid(uid: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .select('*')
      .eq('uid', uid)
      .single();

    if (error && error.code !== 'PGRST116') throw new Error(error.message);
    if (!data) return null;

    const isUnpublished =
      data.is_published === false ||
      data.status === 'unpublished' ||
      data.status === 'internal' ||
      (typeof data.deskripsi === 'string' && data.deskripsi.includes('[AGENDA_STATUS:unpublished]'));

    return {
      ...data,
      is_published: !isUnpublished,
      status: isUnpublished ? 'unpublished' : (data.status || 'published'),
    };
  }

  /**
   * Melakukan insert atau update pada agenda
   */
  static async upsertAgenda(payload: any) {
    const supabaseAdmin = await createServerClient();

    // Normalisasi status publikasi
    const isPublished =
      payload.is_published !== false &&
      payload.status !== 'unpublished' &&
      payload.status !== 'internal';

    let deskripsi = payload.deskripsi || '';
    // Hapus marker lama dan sematkan marker jika status unpublish/internal
    deskripsi = deskripsi.replace(/<!--\s*\[AGENDA_STATUS:[^\]]+\]\s*-->/gi, '').trim();
    if (!isPublished) {
      deskripsi = `${deskripsi} <!-- [AGENDA_STATUS:unpublished] -->`;
    }

    const payloadWithStatus = {
      ...payload,
      deskripsi,
      is_published: isPublished,
      status: isPublished ? 'published' : 'unpublished',
      updated_at: new Date().toISOString(),
    };

    // Percobaan 1: Upsert langsung dengan kolom is_published & status
    let { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .upsert(payloadWithStatus, { onConflict: 'uid' })
      .select();

    // Jika remote database belum memiliki kolom baru di schema cache, fallback tanpa kolom tersebut
    if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
      console.warn('[AgendaRepository] Database schema belum memiliki kolom is_published/status, melakukan fallback simpan aman:', error.message);
      const sanitized = { ...payloadWithStatus };
      delete sanitized.is_published;
      delete sanitized.status;

      const fallbackRes = await supabaseAdmin
        .from('jlke_agenda')
        .upsert(sanitized, { onConflict: 'uid' })
        .select();

      if (fallbackRes.error) throw new Error(fallbackRes.error.message);
      data = fallbackRes.data;
    } else if (error) {
      throw new Error(error.message);
    }

    return (data || []).map((item: any) => ({
      ...item,
      is_published: isPublished,
      status: isPublished ? 'published' : 'unpublished',
    }));
  }

  /**
   * Toggle status publikasi agenda (Publish di Beranda vs Unpublish / Internal)
   */
  static async togglePublishAgenda(uid: string, isPublished: boolean) {
    const existing = await this.getAgendaByUid(uid);
    if (!existing) throw new Error('Agenda tidak ditemukan');

    return await this.upsertAgenda({
      ...existing,
      is_published: isPublished,
      status: isPublished ? 'published' : 'unpublished',
    });
  }

  /**
   * Menghapus agenda berdasarkan uid
   */
  static async deleteAgenda(uid: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin
      .from('jlke_agenda')
      .delete()
      .eq('uid', uid);

    if (error) throw new Error(error.message);
    return data;
  }
}
