import { saveImage } from "@/lib/storage/images";
import { fetchRemoteImage, RemoteFetchError } from "@/lib/storage/remote";

export type RemoteImage = { url: string; alt: string };
export type ImportResult = {
  imported: { url: string; alt: string; source: string }[];
  failed: { source: string; error: string }[];
};

/**
 * Downloads images from public URLs into this store's storage (SSRF-safe, see lib/storage/remote).
 * Failures are reported per image; nothing is attached to a product here.
 */
export async function importRemoteImages(
  storeId: string,
  images: RemoteImage[],
  fetcher: typeof fetchRemoteImage = fetchRemoteImage,
): Promise<ImportResult> {
  const out: ImportResult = { imported: [], failed: [] };
  const queue = [...images.entries()];
  const results: (
    ImportResult["imported"][number] | ImportResult["failed"][number]
  )[] = [];
  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [i, img] = next;
      try {
        const { bytes, kind } = await fetcher(img.url);
        const url = await saveImage(storeId, bytes, kind);
        results[i] = { url, alt: img.alt, source: img.url };
      } catch (e) {
        results[i] = {
          source: img.url,
          error:
            e instanceof RemoteFetchError
              ? e.message
              : "לא ניתן לשמור את התמונה",
        };
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  for (const r of results)
    if ("error" in r) out.failed.push(r);
    else out.imported.push(r);
  return out;
}
