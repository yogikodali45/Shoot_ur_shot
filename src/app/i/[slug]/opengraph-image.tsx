import { ImageResponse } from "next/og";
import { getPublicInvite } from "@/lib/server/invites";

export const alt = "you've got an invite 💌";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const invite = await getPublicInvite(slug).catch(() => null);
  const from = invite?.config.from ?? "someone";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FF3D8B",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 28,
          fontFamily: "sans-serif",
          color: "#141014",
        }}
      >
        <div
          style={{
            display: "flex",
            background: "#fff",
            border: "6px solid #141014",
            borderRadius: 999,
            padding: "10px 32px",
            fontSize: 40,
            fontWeight: 700,
            boxShadow: "8px 8px 0 #141014",
          }}
        >
          shoot ur shot 💘
        </div>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 900, letterSpacing: -2 }}>you&apos;ve got mail 💌</div>
        <div
          style={{
            display: "flex",
            background: "#C8F53A",
            border: "6px solid #141014",
            borderRadius: 999,
            padding: "18px 48px",
            fontSize: 48,
            fontWeight: 800,
            boxShadow: "10px 10px 0 #141014",
          }}
        >
          from {from.slice(0, 24)} · tap to open
        </div>
      </div>
    ),
    size,
  );
}
