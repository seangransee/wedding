import { readFile } from "fs/promises";
import path from "path";
import { ImageResponse } from "next/og";

// The /program link preview (iMessage and friends), in the program's own look: ivory paper, forest-green ink,
// italic Cormorant names with a pink script ampersand, small-caps lines, and the ink sketch of The Blackstone.

const PAPER = "#fbf7ef";
const INK = "#1b4a32";
const MUTED = "#587262";
const RULE = "#d8d9c6";
const ACCENT = "#be185d";

const publicPath = (...segments: string[]) => path.join(process.cwd(), "public", ...segments);

const fontItalic = readFile(publicPath("fonts", "CormorantGaramond-Italic.ttf"));
// Digits remapped to their lining forms, since the page sets `lining-nums` and Satori ignores font features.
const fontSemiBold = readFile(publicPath("fonts", "CormorantGaramond-SemiBold-LiningFigures.ttf"));
const fontScript = readFile(publicPath("fonts", "GreatVibes-Regular.ttf"));
// The sketch is drawn in black; the page recolours it through a CSS mask, which Satori can't do, so recolour the SVG.
const sketch = readFile(publicPath("program", "blackstone.svg"), "utf8").then(
  (svg) => `data:image/svg+xml;base64,${Buffer.from(svg.replaceAll('stroke="#000"', `stroke="${INK}"`)).toString("base64")}`,
);

const SKETCH_HEIGHT = 470;
const SKETCH_WIDTH = Math.round((SKETCH_HEIGHT * 373) / 362);

function SmallCaps({ children, color, size, spacing = 0.2 }: { children: string; color: string; size: number; spacing?: number }) {
  return (
    <div
      style={{
        display: "flex",
        color,
        fontFamily: "Cormorant SemiBold",
        fontSize: size,
        letterSpacing: `${spacing}em`,
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

/** A short fine rule either side of `children`, like the program's headings and ampersand. */
function BetweenRules({ children, color, width, gap }: { children: React.ReactNode; color: string; width: number; gap: number }) {
  const rule = <div style={{ display: "flex", width, height: 1.5, background: color }} />;
  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      {rule}
      {children}
      {rule}
    </div>
  );
}

export async function generateProgramOgImage() {
  const [italic, semiBold, script, sketchSrc] = await Promise.all([fontItalic, fontSemiBold, fontScript, sketch]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: PAPER, padding: 26 }}>
        {/* The same double pink frame as the program's unplugged-notice card. */}
        <div
          style={{
            flex: 1,
            display: "flex",
            border: `1.5px solid ${ACCENT}`,
            padding: 7,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              border: `1px solid rgba(190, 24, 93, 0.45)`,
              padding: "0 64px 0 52px",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img> only. */}
            <img src={sketchSrc} width={SKETCH_WIDTH} height={SKETCH_HEIGHT} alt="" style={{ marginTop: 18 }} />

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                color: INK,
              }}
            >
              <BetweenRules color={RULE} width={64} gap={22}>
                <SmallCaps color={ACCENT} size={26} spacing={0.24}>
                  The Program
                </SmallCaps>
              </BetweenRules>

              <div style={{ display: "flex", marginTop: 34 }}>
                <SmallCaps color={MUTED} size={20}>
                  The wedding of
                </SmallCaps>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  fontFamily: "Cormorant Italic",
                  fontStyle: "italic",
                  fontSize: 84,
                  lineHeight: 1,
                  marginTop: 14,
                }}
              >
                <div style={{ display: "flex" }}>Sean Gransee</div>
                <div style={{ display: "flex", margin: "2px 0 8px" }}>
                  <BetweenRules color="rgba(190, 24, 93, 0.45)" width={70} gap={22}>
                    <div style={{ display: "flex", color: ACCENT, fontFamily: "Great Vibes", fontStyle: "normal", fontSize: 70 }}>
                      &amp;
                    </div>
                  </BetweenRules>
                </div>
                <div style={{ display: "flex" }}>Lexi Lorimer</div>
              </div>

              <div style={{ display: "flex", marginTop: 34 }}>
                <SmallCaps color={INK} size={24}>
                  Saturday, December 12, 2026
                </SmallCaps>
              </div>
              <div style={{ display: "flex", marginTop: 8 }}>
                <SmallCaps color={MUTED} size={20}>
                  The Blackstone · Chicago
                </SmallCaps>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Cormorant Italic", data: italic, weight: 400, style: "italic" },
        { name: "Cormorant SemiBold", data: semiBold, weight: 600, style: "normal" },
        { name: "Great Vibes", data: script, weight: 400, style: "normal" },
      ],
    },
  );
}
