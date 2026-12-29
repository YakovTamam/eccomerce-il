import { ImageResponse } from "next/og";
import { findPublished } from "@/lib/articles";
import { BRAND_MARK_DATA_URI } from "@/lib/brand/mark";
import { heebo } from "@/lib/seo/og-font";
import { rtlLine, SITE_NAME, wrapWords } from "@/lib/seo/platform";

export const alt = "מדריך של איקומרס.ישראל";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function GuideImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const a = findPublished((await params).slug);
  if (!a) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        justifyContent: "space-between",
        padding: 72,
        background: "#06050f",
        color: "#f5f3ff",
        fontFamily: "Heebo",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          fontSize: 82,
          fontWeight: 800,
          lineHeight: 1.15,
        }}
      >
        {wrapWords(a.title, 24).map((l) => (
          <div key={l} style={{ display: "flex" }}>
            {rtlLine(l)}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          fontSize: 38,
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex" }}>{rtlLine(SITE_NAME)}</div>
        <img src={BRAND_MARK_DATA_URI} width={72} height={72} alt="" />
      </div>
    </div>,
    { ...size, fonts: [await heebo(800), await heebo(500)] },
  );
}
