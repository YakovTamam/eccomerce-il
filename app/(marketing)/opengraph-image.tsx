import { ImageResponse } from "next/og";
import { heebo } from "@/lib/seo/og-font";
import { rtlLine, SITE_NAME, SITE_TAGLINE } from "@/lib/seo/platform";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 36,
        background:
          "radial-gradient(60% 60% at 80% 0%, rgba(139,92,246,0.45), transparent 70%), radial-gradient(50% 50% at 10% 100%, rgba(217,70,239,0.3), transparent 70%), #06050f",
        color: "#f5f3ff",
        fontFamily: "Heebo",
      }}
    >
      <div
        style={{
          width: 150,
          height: 150,
          borderRadius: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #6d28d9, #9333ea 55%, #c026d3)",
          fontSize: 100,
          fontWeight: 800,
          color: "#fff",
          boxShadow: "0 0 80px rgba(147,51,234,0.6)",
        }}
      >
        א
      </div>
      <div style={{ display: "flex", fontSize: 96, fontWeight: 800 }}>
        {rtlLine(SITE_NAME)}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 48,
          fontWeight: 500,
          color: "#b4aed4",
        }}
      >
        {rtlLine(SITE_TAGLINE)}
      </div>
    </div>,
    { ...size, fonts: [await heebo(800), await heebo(500)] },
  );
}
