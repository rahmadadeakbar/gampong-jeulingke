import { StorageRepository } from "../repository/storage.repository";

export class StorageService {
  /**
   * Upload a file and get its public URL
   */
  static async uploadAndGetUrl(bucketName: string, fileName: string, file: Buffer | Blob | File, contentType?: string): Promise<string> {
    try {
      await StorageRepository.uploadFile(bucketName, fileName, file, contentType);
      return StorageRepository.getPublicUrl(bucketName, fileName);
    } catch (error: any) {
      console.error(`[StorageService.uploadAndGetUrl] Error:`, error);
      throw new Error(error.message || 'Gagal mengunggah gambar');
    }
  }

  /**
   * Delete files by their URLs
   */
  static async deleteFilesByUrls(bucketName: string, urls: string[]) {
    try {
      const paths = urls.map(url => {
        // Extract the path from the URL.
        // Assuming format: .../storage/v1/object/public/bucketName/path/to/file
        const splitStr = `/${bucketName}/`;
        if (url.includes(splitStr)) {
          return url.split(splitStr)[1];
        }
        return url; // fallback
      }).filter(Boolean);

      if (paths.length > 0) {
        await StorageRepository.deleteFiles(bucketName, paths);
      }
    } catch (error: any) {
      console.error(`[StorageService.deleteFilesByUrls] Error:`, error);
      throw new Error(error.message || 'Gagal menghapus gambar');
    }
  }
}
