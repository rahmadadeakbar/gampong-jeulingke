import { supabaseAdmin } from "@/lib/supabase/admin";

export class TablesRepository {
  static async getTablesMetadata() {
    const { data, error } = await supabaseAdmin.rpc('jlke_get_tables_metadata');
    if (error) throw new Error(error.message);
    return data;
  }

  static async getBucketsMetadata() {
    const { data, error } = await supabaseAdmin.rpc('jlke_get_buckets_metadata');
    if (error) throw new Error(error.message);
    return data;
  }
}
