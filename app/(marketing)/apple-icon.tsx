import { ImageResponse } from "next/og";
import { heebo } from "@/lib/seo/og-font";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #6d28d9, #9333ea 55%, #c026d3)",
        color: "#fff",
        fontSize: 118,
        fontWeight: 800,
        fontFamily: "Heebo",
      }}
    >
      א
    </div>,
    { ...size, fonts: [await heebo(800)] },
  );
}
