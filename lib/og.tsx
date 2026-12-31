import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

async function fonts() {
  const dir = join(process.cwd(), "assets/og");
  const [sans, mono] = await Promise.all([
    readFile(join(dir, "Geist-Medium.ttf")),
    readFile(join(dir, "GeistMono-Medium.ttf")),
  ]);
  return [
    { name: "Geist", data: sans, weight: 500 as const, style: "normal" as const },
    { name: "Geist Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
}

const ticks = ["0", "250", "500", "750", "1000 ms"];

/** Shared social card: black ground, ms ruler, one amber bar. */
export async function renderOgImage({ eyebrow, title, footer }: { eyebrow: string; title: string; footer?: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#000000",
          color: "#ededed",
          padding: "64px 72px",
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 30, letterSpacing: "-0.01em" }}>PerfAnalyzer</div>
          <div style={{ fontFamily: "Geist Mono", fontSize: 22, color: "#8b8b92" }}>{eyebrow}</div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: title.length > 48 ? 64 : 76,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            maxWidth: 1000,
          }}
        >
          {title}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "Geist Mono",
              fontSize: 18,
              color: "#6b6b70",
            }}
          >
            {ticks.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <div style={{ display: "flex", height: 14, background: "#111113", borderRadius: 4 }}>
            <div style={{ marginLeft: "8%", width: "14%", background: "#2a2a2e", borderRadius: 4 }} />
            <div style={{ marginLeft: "3%", width: "46%", background: "#f5a524", borderRadius: 4 }} />
            <div style={{ marginLeft: "3%", width: "10%", background: "#2a2a2e", borderRadius: 4 }} />
          </div>
          {footer && <div style={{ display: "flex", fontSize: 22, color: "#a1a1a6", marginTop: 8 }}>{footer}</div>}
        </div>
      </div>
    ),
    { ...ogSize, fonts: await fonts() }
  );
}
