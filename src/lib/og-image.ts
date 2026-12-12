import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;
const MONO =
  "'JetBrains Mono','DejaVu Sans Mono',Menlo,Consolas,monospace";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pickFontSize(length: number): number {
  if (length <= 22) return 88;
  if (length <= 34) return 68;
  if (length <= 50) return 54;
  return 44;
}

function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length > maxLines) lines.length = maxLines;

  const shown = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (shown < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    if (last.length > maxChars - 1) last = last.slice(0, maxChars - 1);
    lines[lines.length - 1] = `${last}…`;
  }

  return lines;
}

function truncate(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

interface OgOptions {
  label: string;
  title: string;
  footer?: string;
}

export async function renderOgPng({
  label,
  title,
  footer,
}: OgOptions): Promise<Buffer> {
  const size = pickFontSize(title.length);
  const maxChars = Math.floor(880 / (0.6 * size));
  const lines = wrap(title, maxChars, 3);
  const lineHeight = Math.round(size * 1.16);
  const titleStartY = 272;

  const titleSvg = lines
    .map(
      (line, i) =>
        `<text x="152" y="${titleStartY + i * lineHeight}" font-family="${MONO}" font-size="${size}" font-weight="700" fill="#071320">${escapeXml(line)}</text>`
    )
    .join('\n  ');

  const lastBaseline = titleStartY + (lines.length - 1) * lineHeight;
  const dividerY = Math.max(430, lastBaseline + 46);
  const footerY = dividerY + 44;

  const footerSvg = footer
    ? `<line x1="152" y1="${dividerY}" x2="1048" y2="${dividerY}" stroke="#d6eaf8" stroke-width="2"/>
  <text x="152" y="${footerY}" font-family="${MONO}" font-size="26" fill="#38485a">${escapeXml(
      truncate(footer, 56)
    )}</text>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#f6f6f6"/>
  <rect x="72" y="72" width="1056" height="486" fill="#ffffff" stroke="#5b9ecb" stroke-width="2"/>
  <rect x="72" y="72" width="10" height="486" fill="#14507a"/>
  <circle cx="152" cy="128" r="8" fill="#9cc9e8"/>
  <circle cx="182" cy="128" r="8" fill="#85c1e9"/>
  <circle cx="212" cy="128" r="8" fill="#5b9ecb"/>
  <text x="152" y="196" font-family="${MONO}" font-size="26" fill="#14507a" letter-spacing="4">${escapeXml(
    label
  )}</text>
  ${titleSvg}
  ${footerSvg}
</svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
