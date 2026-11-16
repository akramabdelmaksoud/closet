import { ImageResponse } from "next/og";

/** Renders the RR monogram as a PNG (used for favicon, apple icon and PWA icons). */
export function brandIcon(size: number, maskable = false) {
  const pad = maskable ? size * 0.12 : 0;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: maskable ? "#0A7C61" : "transparent" }}>
        <div
          style={{
            width: size - pad * 2,
            height: size - pad * 2,
            borderRadius: maskable ? 0 : size * 0.24,
            background: "linear-gradient(135deg, #0B8466 0%, #08857A 45%, #1F5FE0 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: (size - pad * 2) * 0.46,
            fontStyle: "italic",
            fontWeight: 700,
            fontFamily: "Georgia, serif",
            letterSpacing: -size * 0.02,
          }}
        >
          RR
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
