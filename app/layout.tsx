import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GradXThon | هاكاثون حفل التخرج",
  description: "لأول مرة في تاريخ KFUPM… حفل التخرج من تصميمك! هاكاثون بمسارين، تقني واستشاري.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "GradXThon", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#1a0438",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
