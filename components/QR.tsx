"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Crisp SVG QR. `path` may be relative; it is resolved against the current origin. */
export function QR({ path, size = 160, dark = "#1A0438", light = "#00000000", className = "" }: { path: string; size?: number; dark?: string; light?: string; className?: string }) {
  const [svg, setSvg] = useState<string>("");
  useEffect(() => {
    const url = path.startsWith("http") ? path : `${window.location.origin}${path}`;
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark, light } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [path, dark, light]);
  return (
    <div
      role="img"
      aria-label="QR"
      className={className}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg.replace("<svg", `<svg width="${size}" height="${size}"`) }}
    />
  );
}
