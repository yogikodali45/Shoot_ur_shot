import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ff3d8b" }}>
        <svg width="150" height="150" viewBox="0 0 64 64">
          <path d="M32 52 13 33a11 11 0 0 1 19-12 11 11 0 0 1 19 12z" fill="#c8f53a" stroke="#141014" strokeWidth="4" strokeLinejoin="round" />
          <path d="M10 54 46 18" stroke="#141014" strokeWidth="4" strokeLinecap="round" />
          <path d="M46 18h-8m8 0v8" stroke="#141014" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}
