import { ImageResponse } from "next/og";

/** Placeholder share image: the name on the dark site background. Replace with a real still when ready. */
export const alt = "Jainam Bhavsar — Photographer & Video Editor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0B0B0B",
          color: "#F2EEE6",
        }}
      >
        <div style={{ fontSize: 92, letterSpacing: 26, paddingLeft: 26 }}>JAINAM</div>
        <div style={{ fontSize: 92, letterSpacing: 26, paddingLeft: 26 }}>BHAVSAR</div>
        <div style={{ marginTop: 44, fontSize: 24, letterSpacing: 8, paddingLeft: 8, color: "#9a968f" }}>
          PHOTOGRAPHER &amp; VIDEO EDITOR
        </div>
      </div>
    ),
    size,
  );
}
