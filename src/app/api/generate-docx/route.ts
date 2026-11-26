import { NextResponse } from 'next/server';
import { convert_surat_raw } from '@/lib/suratGenerator';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
  try {
    const { templateUrl, data, previewId, includeSignature } = await req.json();

    if (!templateUrl || !data) {
      return NextResponse.json(
        { error: 'templateUrl and data are required' },
        { status: 400 }
      );
    }

    // Generate buffer replacing all placeholder text with data
    const buf = await convert_surat_raw(templateUrl, data, {
      includeSignature: !!includeSignature || data?.includeSignature === true,
    });

    // 6. Upload to Supabase Storage (Option 2)
    const bucketName = 'jlke_surat_previews';
    const fileName = previewId ? `preview_${previewId}.docx` : 'surattemplate.docx';

    // Check if bucket exists, if not create it
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    if (!buckets?.find((b: any) => b.name === bucketName)) {
      await supabaseAdmin.storage.createBucket(bucketName, { public: true });
    }

    // Delete old file first before creating new one
    await supabaseAdmin.storage.from(bucketName).remove([fileName]);

    // Upload the new file
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucketName)
      .upload(fileName, buf, {
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        upsert: true,
      });

    if (uploadError) {
      throw uploadError;
    }

    // Get public URL
    const { data: publicUrlData } = supabaseAdmin.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    return NextResponse.json({ success: true, url: publicUrlData.publicUrl });
  } catch (error: any) {
    let errorMessage = error.message || 'Internal Server Error';
    if (error.properties && error.properties.errors instanceof Array) {
      errorMessage = error.properties.errors.map((e: any) => e.properties.explanation).join('\\n');
      console.error('Docxtemplater Errors:\\n', errorMessage);
    } else {
      console.error('Error generating docx:', error);
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 400 }
    );
  }
}
