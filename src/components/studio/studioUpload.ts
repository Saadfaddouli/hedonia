import { supabase } from '../../lib/supabase';

const BUCKET = 'hedonia-studio';

/** Upload logo / visuel client → URL publique Supabase (null si hors ligne). */
export async function uploadStudioAsset(file: File): Promise<string | null> {
  if (!supabase) return null;
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    console.warn('[studio] upload', error.message);
    return null;
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
