// Web fonts, self-hosted so builds never download from Google Fonts (those downloads made Vercel builds fail
// intermittently). Latin-subset WOFF2 files from Fontsource; all are SIL Open Font License 1.1 (see OFL.md).
import localFont from "next/font/local";

export const primarySerif = localFont({
  variable: "--font-geist-sans",
  display: "swap",
  src: [
    { path: "./cormorant-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./cormorant-garamond-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./cormorant-garamond-latin-600-italic.woff2", weight: "600", style: "italic" },
  ],
});

export const secondarySerif = localFont({
  variable: "--font-geist-mono",
  display: "swap",
  src: [
    { path: "./libre-baskerville-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./libre-baskerville-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
});

export const brandScript = localFont({
  variable: "--font-brand-script",
  display: "swap",
  src: "./great-vibes-latin-400-normal.woff2",
  weight: "400",
  style: "normal",
});

/** Body type for /program only. */
export const programSerif = localFont({
  variable: "--font-program-body",
  display: "swap",
  src: [
    { path: "./eb-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./eb-garamond-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./eb-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./eb-garamond-latin-500-italic.woff2", weight: "500", style: "italic" },
  ],
});
