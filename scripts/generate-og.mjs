import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const WIDTH = 1200;
const HEIGHT = 630;
const mono = "'JetBrains Mono','DejaVu Sans Mono',Menlo,monospace";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#f6f6f6"/>

  <rect x="72" y="72" width="1056" height="486" fill="#ffffff" stroke="#5b9ecb" stroke-width="2"/>
  <rect x="72" y="72" width="10" height="486" fill="#14507a"/>

  <circle cx="152" cy="128" r="8" fill="#9cc9e8"/>
  <circle cx="182" cy="128" r="8" fill="#85c1e9"/>
  <circle cx="212" cy="128" r="8" fill="#5b9ecb"/>

  <text x="152" y="205" font-family="${mono}" font-size="26" fill="#14507a" letter-spacing="4">// PORTFOLIO</text>

  <text x="150" y="305" font-family="${mono}" font-size="88" font-weight="700" fill="#071320">Egi Putra Ragil</text>

  <text x="152" y="368" font-family="${mono}" font-size="38" font-weight="600" fill="#14507a">Fullstack Developer</text>

  <line x1="152" y1="418" x2="1048" y2="418" stroke="#d6eaf8" stroke-width="2"/>

  <text x="152" y="478" font-family="${mono}" font-size="28" fill="#38485a">$ TypeScript &#183; PHP &#183; Laravel &#183; Docker</text>
</svg>`;

await mkdir('public', { recursive: true });
await sharp(Buffer.from(svg)).png().toFile('public/og-default.png');
console.log('wrote public/og-default.png');
