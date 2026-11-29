import type { Metadata } from "next";
import { brandScript, primarySerif, secondarySerif } from "@/fonts";
import "react-data-grid/lib/styles.css";
import "react-photo-album/rows.css";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.sexiwedding.com"),
  title: "Sexi Wedding",
  description: "Sean + Lexi = Sexi",
  other: {
    "deployment-marker": "cloud-codex-2026-10-02",
    "deploy-check": "2026-10-17",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/png" href="/favicon.ico" />
        <link rel="shortcut icon" href="/favicon.ico" />
      </head>
      <body
        className={`${primarySerif.variable} ${secondarySerif.variable} ${brandScript.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
