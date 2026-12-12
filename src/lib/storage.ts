import { put, del } from "@vercel/blob";

export interface UploadResult {
  storageType: "vercel-blob" | "database";
  blobUrl: string | null;
  fileData: Buffer | null;
}

export async function storeFileObject(
  pathname: string,
  buffer: Buffer,
  contentType: string
): Promise<UploadResult> {
  // Jika token Vercel Blob tersedia, simpan langsung ke Vercel Cloud Object Storage
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(pathname, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: true,
    });
    return {
      storageType: "vercel-blob",
      blobUrl: blob.url,
      fileData: null,
    };
  }

  // Fallback otomatis ke Neon PostgreSQL Bytes agar deployment ke Vercel tetap 100% berfungsi tanpa konfigurasi tambahan
  return {
    storageType: "database",
    blobUrl: null,
    fileData: buffer,
  };
}

export async function removeFileObject(
  storageType: string,
  blobUrl: string | null
): Promise<void> {
  if (storageType === "vercel-blob" && blobUrl && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await del(blobUrl);
    } catch (err) {
      console.error("Gagal menghapus objek dari Vercel Blob:", err);
    }
  }
}
