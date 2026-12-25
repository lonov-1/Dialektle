import { ImageResponse } from "next/og";

export const alt = "Dialektle – Wo sagt man dieses Wort?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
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
          background: "#f6f0e2",
          color: "#2b2620",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 110, fontWeight: 700 }}>
          Dialektle<span style={{ color: "#b98a2f" }}>.</span>
        </div>
        <div style={{ width: 160, height: 6, background: "#b98a2f", borderRadius: 3, margin: "28px 0" }} />
        <div style={{ fontSize: 44, color: "#1f4d3a" }}>Wo sagt man dieses Wort?</div>
        <div style={{ fontSize: 30, color: "#6f6455", marginTop: 18 }}>
          Jeden Tag ein Dialektwort · 5 Versuche · Österreich, Deutschland, Schweiz
        </div>
      </div>
    ),
    size,
  );
}
