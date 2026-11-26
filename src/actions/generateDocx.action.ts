"use server";

import { convert_surat_raw } from '@/lib/suratGenerator';
import { StorageService } from '@/data/services/storage.service';

export async function generateDocxAction(
  templateUrl: string, 
  data: any, 
  previewId?: string,
  options?: { includeSignature?: boolean } | boolean
) {
  try {
    if (!templateUrl || !data) {
      throw new Error('templateUrl and data are required');
    }

    const shouldIncludeSignature = typeof options === 'boolean'
      ? options
      : options?.includeSignature ?? (data?.includeSignature === true);

    // Generate buffer replacing all placeholder text with data (including signature if requested)
    const buf = await convert_surat_raw(templateUrl, data, {
      includeSignature: shouldIncludeSignature,
    });

    const bucketName = 'jlke_surat_previews';
    const fileName = previewId ? `preview_${previewId}.docx` : 'surattemplate.docx';

    // Delete old file
    await StorageService.deleteFilesByUrls(bucketName, [fileName]);

    // Upload new file and get URL
    const url = await StorageService.uploadAndGetUrl(
      bucketName, 
      fileName, 
      buf, 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );

    return { success: true, url };
  } catch (error: any) {
    let errorMessage = error.message || 'Internal Server Error';
    if (error.properties && error.properties.errors instanceof Array) {
      errorMessage = error.properties.errors.map((e: any) => e.properties.explanation).join('\n');
      console.error('Docxtemplater Errors:\n', errorMessage);
    } else {
      console.error('Error generating docx:', error);
    }
    
    return { success: false, error: errorMessage };
  }
}
