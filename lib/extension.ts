import manifest from "@/extension/manifest.json";

/**
 * Chrome Web Store item ID of the PerfAnalyzer extension (the 32-letter ID shown in
 * the Developer Dashboard). Leave it null until the listing is approved and public:
 * while it is null the site shows "in review" instead of a store link that would 404.
 */
export const CHROME_WEB_STORE_ID: string | null = null;

/** Public Chrome Web Store listing, or null while the item is not published yet. */
export function chromeWebStoreUrl(id: string | null = CHROME_WEB_STORE_ID): string | null {
  if (!id) return null;
  if (!/^[a-p]{32}$/.test(id)) throw new Error(`Invalid Chrome Web Store item ID: ${id}`);
  return `https://chromewebstore.google.com/detail/${id}`;
}

export const extensionVersion = manifest.version;
export const extensionName = manifest.name;

export const REPO_URL = "https://github.com/eduardomioto/devtools-performance-insights";
export const EXTENSION_SOURCE_URL = `${REPO_URL}/tree/main/extension`;
