// The World Today - front page for Saturday 5 December 2026.
// Pure-code 1024x1024 PNG renderer: no network, no assets, deterministic.
import { deflateSync } from "node:zlib";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPx(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++)
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) setPx(i, j, c);
}
function ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++) {
      const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
      if (d <= r && d >= r - t) setPx(i, j, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    rect(x - (t >> 1), y - (t >> 1), t, t, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  for (let j = minY; j <= maxY; j++)
    for (let i = minX; i <= maxX; i++) {
      const a = ((x1 - i) * (y2 - j) - (y1 - j) * (x2 - i)) / area;
      const b = ((x2 - i) * (y0 - j) - (y2 - j) * (x0 - i)) / area;
      const d = 1 - a - b;
      if (a >= 0 && b >= 0 && d >= 0) setPx(i, j, c);
    }
}

// 5x7 bitmap font, one string per glyph, rows joined by "/".
const FONT: Record<string, string> = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".####/#..../#..../#..../#..../#..../.####",
  D: "###../#..#./#...#/#...#/#...#/#..#./###..",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".####/#..../#..../#.###/#...#/#...#/.###.",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: ".###./..#../..#../..#../..#../..#../.###.",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/##..#/#.#.#/#..##/#...#/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#",
  X: "#...#/.#.#./..#../..#../..#../.#.#./#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  "0": ".###./#..##/#.#.#/##..#/#...#/#...#/.###.",
  "1": "..#../.##../..#../..#../..#../..#../.###.",
  "2": ".###./#...#/....#/...#./..#../.#.../#####",
  "3": "#####/...#./..#../...#./....#/#...#/.###.",
  "4": "...#./..##./.#.#./#..#./#####/...#./...#.",
  "5": "#####/#..../####./....#/....#/#...#/.###.",
  "6": "..#../.#.../#..../####./#...#/#...#/.###.",
  "7": "#####/....#/...#./..#../..#../..#../..#..",
  "8": ".###./#...#/#...#/.###./#...#/#...#/.###.",
  "9": ".###./#...#/#...#/.####/....#/...#./..#..",
  " ": "...../...../...../...../...../...../.....",
  ".": "...../...../...../...../...../.##../.##..",
  ",": "...../...../...../...../.##../.##../.#...",
  "-": "...../...../...../#####/...../...../.....",
  "'": "..#../..#../.#.../...../...../...../.....",
  ":": "...../.##../.##../...../.##../.##../.....",
  "!": "..#../..#../..#../..#../..#../...../..#..",
  "/": "....#/....#/...#./..#../.#.../#..../#....",
  "+": "...../..#../..#../#####/..#../..#../.....",
  "%": "##..#/##.#./....#/...#./..#../.#.##/#..##",
  "(": "...#./..#../.#.../.#.../.#.../..#../...#.",
  ")": ".#.../..#../...#./...#./...#./..#../.#...",
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT[" "];
    const rows = glyph.split("/");
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (rows[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function drawCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, Math.round(cx - textWidth(s, scale) / 2), y, scale, c);
}

// Palette
const CREAM: RGB = [247, 242, 231];
const INK: RGB = [24, 24, 38];
const NAVY: RGB = [18, 32, 64];
const RED: RGB = [196, 30, 42];
const GOLD: RGB = [240, 180, 40];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [90, 92, 104];
const SKY: RGB = [70, 130, 200];
const TEAL: RGB = [0, 128, 128];
const ORANGE: RGB = [232, 116, 28];
const GREEN: RGB = [34, 140, 74];
const PURPLE: RGB = [110, 64, 170];

interface Story {
  kicker: string;
  head: string[];
  body: string[];
  accent: RGB;
  icon: (x: number, y: number) => void;
}

// Icon painters, drawn in a 120x120 box at (x, y).
function iconUkraine(x: number, y: number): void {
  rect(x + 8, y + 58, 104, 54, [210, 205, 190]);            // building
  rect(x + 8, y + 50, 104, 10, INK);                          // roof
  for (let i = 0; i < 4; i++) rect(x + 18 + i * 26, y + 70, 14, 18, SKY);
  rect(x + 52, y + 92, 16, 20, INK);                          // door
  tri(x + 84, y + 6, x + 112, y + 34, x + 92, y + 40, RED);   // incoming strike
  line(x + 78, y + 2, x + 92, y + 26, 4, ORANGE);
  disc(x + 96, y + 44, 11, ORANGE); disc(x + 96, y + 44, 6, GOLD);
}
function iconSarov(x: number, y: number): void {
  ring(x + 60, y + 58, 34, 5, PURPLE);                        // atom orbits
  ring(x + 60, y + 58, 22, 4, SKY);
  disc(x + 60, y + 58, 9, RED);
  disc(x + 60, y + 24, 6, GOLD); disc(x + 90, y + 76, 6, GOLD); disc(x + 30, y + 76, 6, GOLD);
  tri(x + 44, y + 112, x + 60, y + 74, x + 76, y + 112, ORANGE); // flame
  tri(x + 52, y + 112, x + 60, y + 88, x + 68, y + 112, GOLD);
}
function iconKimXi(x: number, y: number): void {
  rect(x + 14, y + 14, 6, 92, INK); rect(x + 100, y + 14, 6, 92, INK);
  rect(x + 20, y + 16, 38, 26, RED);                          // China flag
  disc(x + 30, y + 26, 5, GOLD);
  rect(x + 62, y + 16, 38, 26, WHITE);                        // North Korea flag
  rect(x + 62, y + 16, 38, 6, SKY); rect(x + 62, y + 36, 38, 6, SKY);
  rect(x + 62, y + 22, 38, 14, RED);
  disc(x + 76, y + 29, 6, WHITE); disc(x + 76, y + 29, 3, RED);
  disc(x + 40, y + 76, 13, [240, 200, 160]); disc(x + 80, y + 76, 13, [240, 200, 160]);
  rect(x + 24, y + 88, 32, 24, NAVY); rect(x + 64, y + 88, 32, 24, INK);
  line(x + 52, y + 96, x + 68, y + 96, 7, [240, 200, 160]);   // handshake
}
function iconGaza(x: number, y: number): void {
  disc(x + 42, y + 34, 20, GREY); disc(x + 72, y + 28, 24, GREY); disc(x + 60, y + 42, 22, GREY);
  for (let i = 0; i < 6; i++) line(x + 24 + i * 15, y + 58, x + 18 + i * 15, y + 76, 4, SKY);
  tri(x + 10, y + 112, x + 38, y + 80, x + 66, y + 112, TEAL);   // tents
  tri(x + 54, y + 112, x + 82, y + 80, x + 110, y + 112, [90, 160, 140]);
  rect(x + 4, y + 110, 112, 6, SKY);                              // flood water
}
function iconElNino(x: number, y: number): void {
  disc(x + 38, y + 38, 22, GOLD); disc(x + 38, y + 38, 16, ORANGE); // sun
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4;
    line(x + 38 + Math.round(26 * Math.cos(t)), y + 38 + Math.round(26 * Math.sin(t)),
         x + 38 + Math.round(34 * Math.cos(t)), y + 38 + Math.round(34 * Math.sin(t)), 4, ORANGE);
  }
  for (let r = 0; r < 3; r++)                                     // sea waves
    for (let i = 0; i < 10; i++)
      rect(x + 8 + i * 11, y + 82 + r * 12 + (i % 2) * 4, 9, 5, SKY);
  rect(x + 92, y + 18, 10, 58, WHITE); frame(x + 92, y + 18, 10, 58, 3, INK); // thermometer
  rect(x + 95, y + 34, 4, 39, RED); disc(x + 97, y + 84, 11, RED);
}
function iconChess(x: number, y: number): void {
  for (let r = 0; r < 4; r++)
    for (let cix = 0; cix < 4; cix++)
      rect(x + 16 + cix * 22, y + 16 + r * 22, 22, 22, (r + cix) % 2 ? INK : WHITE);
  frame(x + 16, y + 16, 88, 88, 4, INK);
  disc(x + 38, y + 38, 9, RED); rect(x + 30, y + 46, 16, 8, RED);   // pawn A
  disc(x + 82, y + 82, 9, GOLD); rect(x + 74, y + 90, 16, 8, GOLD); // pawn B
}

const STORIES: Story[] = [
  {
    kicker: "UKRAINE - WAR",
    head: ["RUSSIAN STRIKES", "KILL 25 IN KYIV"],
    body: ["Airstrikes hit the", "capital and damaged", "Germany's embassy.", "Berlin summons envoy."],
    accent: RED, icon: iconUkraine,
  },
  {
    kicker: "RUSSIA - NUCLEAR",
    head: ["FIRE KILLS 5 AT", "SAROV ATOM LAB"],
    body: ["Blaze at Russia's top", "nuclear research site.", "Officials say there is", "no radiation risk."],
    accent: PURPLE, icon: iconSarov,
  },
  {
    kicker: "ASIA - DIPLOMACY",
    head: ["KIM JONG UN IN", "CHINA TO MEET XI"],
    body: ["North Korea's leader", "makes first state", "visit to Beijing, with", "pomp and symbolism."],
    accent: ORANGE, icon: iconKimXi,
  },
  {
    kicker: "GAZA - HUMANITARIAN",
    head: ["WINTER RAINS", "FLOOD GAZA CAMPS"],
    body: ["Torrential rain", "swamps tents of", "displaced families,", "deepening the crisis."],
    accent: TEAL, icon: iconGaza,
  },
  {
    kicker: "CLIMATE - WMO",
    head: ["SUPERSIZED", "EL NINO TO 2027"],
    body: ["WMO warns a powerful", "El Nino persists into", "2027, raising heat,", "flood + drought risk."],
    accent: SKY, icon: iconElNino,
  },
  {
    kicker: "SPORT - CHESS",
    head: ["GUKESH HELD BY", "SINDAROV AGAIN"],
    body: ["World title game", "ends drawn. Uzbek", "Sindarov keeps his", "two-point lead."],
    accent: GREEN, icon: iconChess,
  },
];

function drawPage(): void {
  rect(0, 0, W, H, CREAM);
  // Masthead
  rect(0, 0, W, 146, NAVY);
  rect(0, 146, W, 8, RED);
  drawCentered("THE WORLD TODAY", W / 2, 14, 8, WHITE);
  drawCentered("SATURDAY 5 DECEMBER 2026", W / 2, 82, 5, GOLD);
  drawCentered("ONE DAY OF WORLD NEWS, SIX STORIES", W / 2, 126, 2, [170, 190, 225]);

  // Story grid: 2 columns x 3 rows
  const margin = 28, gap = 20;
  const cardW = (W - margin * 2 - gap) / 2;   // 474
  const top = 166;
  const cardH = 254;
  STORIES.forEach((s, idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const x = margin + col * (cardW + gap);
    const y = top + row * (cardH + 14);
    rect(x, y, cardW, cardH, WHITE);
    frame(x, y, cardW, cardH, 3, INK);
    rect(x, y, cardW, 34, s.accent);
    drawText(s.kicker, x + 16, y + 8, 3, WHITE);
    drawText(String(idx + 1), x + cardW - 34, y + 5, 4, WHITE);
    s.icon(x + 14, y + 52);
    let hy = y + 56;
    for (const hline of s.head) { drawText(hline, x + 146, hy, 3, INK); hy += 30; }
    let by = hy + 14;
    for (const bline of s.body) { drawText(bline, x + 146, by, 2, GREY); by += 22; }
    rect(x + 146, by + 6, 120, 5, s.accent);
  });

  // Footer
  const fy = top + 3 * cardH + 2 * 14 + 12;
  rect(0, fy, W, H - fy, NAVY);
  drawCentered("KYIV - SAROV - BEIJING - GAZA - THE PACIFIC - THE CHESSBOARD", W / 2, fy + 14, 2, WHITE);
}

// --- PNG encoding (truecolour, no interlace) ---
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let j = 0; j < H; j++) {
    raw[j * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(j * W * 3, (j + 1) * W * 3), j * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Guard: refuse to write anything the gate would reject.
function validate(png: Buffer): void {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < signature.length; i++)
    if (png[i] !== signature[i]) throw new Error("not a PNG");
  if (png.length > 1048576) throw new Error(`image too large: ${png.length} bytes`);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width > 1024 || height > 1024) throw new Error(`image too big: ${width}x${height}`);
  if (STORIES.length !== 6) throw new Error("front page must carry exactly six stories");
  for (const s of STORIES)
    for (const lineText of [...s.head, ...s.body])
      if (textWidth(lineText, 2) > 474 - 146 - 12 && s.body.includes(lineText))
        throw new Error(`body line overflows its card: ${lineText}`);
}

function main(): void {
  drawPage();
  const png = encodePng();
  validate(png);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  // Clear only the children: /output may be a bind mount, removing it throws EBUSY.
  for (const name of readdirSync(outDir)) rmSync(join(outDir, name), { recursive: true, force: true });
  writeFileSync(join(outDir, "entry.png"), png);
  console.log(`wrote entry.png ${png.length} bytes`);
}
main();
