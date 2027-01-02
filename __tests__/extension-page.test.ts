import { CHROME_WEB_STORE_ID, chromeWebStoreUrl, extensionVersion } from "@/lib/extension";
import manifest from "@/extension/manifest.json";

describe("Chrome Web Store link", () => {
  it("builds the public listing URL from a valid item ID", () => {
    const id = "abcdefghijklmnopabcdefghijklmnop";
    expect(chromeWebStoreUrl(id)).toBe(`https://chromewebstore.google.com/detail/${id}`);
  });

  it("returns null while the item is not published", () => {
    expect(chromeWebStoreUrl(null)).toBeNull();
  });

  it("rejects IDs that are not 32 letters a–p, so a typo cannot ship a broken link", () => {
    expect(() => chromeWebStoreUrl("not-an-id")).toThrow(/Invalid Chrome Web Store item ID/);
    expect(() => chromeWebStoreUrl("abcdefghijklmnopabcdefghijklmnoz")).toThrow();
  });

  it("keeps the configured ID valid and the shown version in sync with manifest.json", () => {
    expect(() => chromeWebStoreUrl(CHROME_WEB_STORE_ID)).not.toThrow();
    expect(extensionVersion).toBe(manifest.version);
  });
});
