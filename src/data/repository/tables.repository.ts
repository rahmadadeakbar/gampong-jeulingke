import { createServerClient } from "@/lib/supabase/server";

export class TablesRepository {
  static async getTablesMetadata() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin.rpc('jlke_get_tables_metadata');
    if (error) throw new Error(error.message);
    return data;
  }

  static async getBucketsMetadata() {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin.rpc('jlke_get_buckets_metadata');
    if (error) throw new Error(error.message);
    return data;
  }
}
