import { config } from "../config/env.js";

// Supabase Storage driver (private bucket). It is loaded only when STORAGE_DRIVER=supabase.
// NOTE: written for the deployment week; test it with a real Supabase project before relying on it.
let client = null;
async function bucket() {
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  }
  return client.storage.from(config.SUPABASE_BUCKET);
}

export const supabaseStorageDriver = {
  name: "supabase",
  async save(relative, buffer, contentType) {
    const { error } = await (await bucket()).upload(relative, buffer, { contentType, upsert: false });
    if (error) throw new Error(`Supabase upload failed: ${error.message}`);
  },
  async read(relative) {
    const { data, error } = await (await bucket()).download(relative);
    if (error) throw new Error(`Supabase download failed: ${error.message}`);
    return Buffer.from(await data.arrayBuffer());
  },
  async remove(relative) {
    const { error } = await (await bucket()).remove([relative]);
    if (error) throw new Error(`Supabase remove failed: ${error.message}`);
  },
  async signedUrl(relative, seconds) {
    const { data, error } = await (await bucket()).createSignedUrl(relative, seconds);
    if (error) throw new Error(`Supabase signed URL failed: ${error.message}`);
    return data.signedUrl;
  },
};
