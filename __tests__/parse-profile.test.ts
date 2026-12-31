import { gzipSync } from "node:zlib";
import { parseProfileText, ProfileError, readProfileText, toRawProfile, MAX_FILE_BYTES } from "@/lib/parse-profile";

const events = [{ name: "navigationStart", ts: 1 }];

describe("toRawProfile", () => {
  it("accepts the Performance panel shape", () => {
    const p = toRawProfile({ traceEvents: events, metadata: { a: 1 } });
    expect(p.traceEvents).toHaveLength(1);
    expect(p.metadata).toEqual({ a: 1 });
  });

  it("accepts a bare array of trace events", () => {
    expect(toRawProfile(events).traceEvents).toHaveLength(1);
  });

  it.each([
    [{ lighthouseVersion: "12.0.0" }, /Lighthouse report/],
    [{ nodes: [], samples: [] }, /CPU profile/],
    [{ log: { entries: [] } }, /HAR file/],
    [{ foo: 1 }, /not a Chrome performance profile/],
    [{ traceEvents: [] }, /no trace events/],
  ])("explains what is wrong with %j", (json, message) => {
    expect(() => toRawProfile(json)).toThrow(message);
  });

  it("turns a JSON syntax error into a ProfileError", () => {
    expect(() => parseProfileText('{"traceEvents": [')).toThrow(ProfileError);
  });
});

describe("readProfileText", () => {
  const json = JSON.stringify({ traceEvents: events });

  it("reads plain JSON and reports progress", async () => {
    const seen: number[] = [];
    const text = await readProfileText(new Blob([json]), (f) => seen.push(f));
    expect(text).toBe(json);
    expect(seen[seen.length - 1]).toBe(1);
  });

  it("gunzips .json.gz by its magic bytes", async () => {
    const text = await readProfileText(new Blob([gzipSync(json)]));
    expect(JSON.parse(text).traceEvents).toHaveLength(1);
  });

  it("rejects empty and oversized files", async () => {
    await expect(readProfileText(new Blob([]))).rejects.toThrow(/empty/);
    const big = { size: MAX_FILE_BYTES + 1 } as Blob;
    await expect(readProfileText(big)).rejects.toThrow(/limit/);
  });
});
