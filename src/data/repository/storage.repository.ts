import { createServerClient } from "@/lib/supabase/server";

export class StorageRepository {
  /**
   * Upload a file to a specific Supabase bucket
   * @param bucketName Name of the bucket
   * @param path Path and filename inside the bucket
   * @param file File buffer or Blob
   * @param contentType Content type of the file
   */
  static async uploadFile(bucketName: string, path: string, file: Buffer | Blob | File, contentType?: string) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin.storage
      .from(bucketName)
      .upload(path, file, {
        upsert: true,
        contentType: contentType,
      });

    if (error) {
      throw new Error(`Gagal mengunggah berkas: ${error.message}`);
    }

    return data;
  }

  /**
   * Get the public URL for a file in a bucket
   */
  static getPublicUrl(bucketName: string, path: string): string {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) return path;
    
    // Hapus awalan / jika ada
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return `${supabaseUrl}/storage/v1/object/public/${bucketName}/${cleanPath}`;
  }

  /**
   * Delete files from a bucket
   */
  static async deleteFiles(bucketName: string, paths: string[]) {
    const supabaseAdmin = await createServerClient();
    const { data, error } = await supabaseAdmin.storage
      .from(bucketName)
      .remove(paths);

    if (error) {
      throw new Error(`Gagal menghapus berkas: ${error.message}`);
    }

    return data;
  }
}
