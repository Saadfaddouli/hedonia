import sharp from 'sharp';
import { readdirSync, mkdirSync } from 'fs';
import { join } from 'path';

const src = 'c:/Users/pc/Downloads/atlantiqueclub/Hédonia Catalogue 2027';
const out = 'data/pdf24-sheets';
mkdirSync(out, { recursive: true });

const files = readdirSync(src)
  .filter((f) => /^\d+\.(png|jpg|jpeg)$/i.test(f))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

const cell = 300;
const cols = 6;

for (let i = 0; i < files.length; i += 12) {
  const chunk = files.slice(i, i + 12);
  const rows = Math.ceil(chunk.length / cols);
  const composites = [];
  for (let k = 0; k < chunk.length; k++) {
    const img = await sharp(join(src, chunk[k]))
      .resize(cell - 12, cell - 40, { fit: 'inside' })
      .png()
      .toBuffer();
    const meta = await sharp(img).metadata();
    const svg = `<svg width="${cell}" height="32"><rect width="100%" height="100%" fill="#141414"/><text x="10" y="22" fill="#fff" font-size="18" font-family="Arial">${chunk[k]}</text></svg>`;
    const tile = await sharp({
      create: { width: cell, height: cell, channels: 3, background: { r: 245, g: 240, b: 232 } },
    })
      .composite([
        { input: Buffer.from(svg), top: 0, left: 0 },
        {
          input: img,
          top: 36 + Math.round((cell - 40 - (meta.height || 0)) / 2),
          left: Math.round((cell - (meta.width || 0)) / 2),
        },
      ])
      .png()
      .toBuffer();
    composites.push({
      input: tile,
      left: (k % cols) * cell,
      top: Math.floor(k / cols) * cell,
    });
  }
  const name = `sheet-${String(i).padStart(3, '0')}.jpg`;
  await sharp({
    create: { width: cols * cell, height: rows * cell, channels: 3, background: '#fff' },
  })
    .composite(composites)
    .jpeg({ quality: 82 })
    .toFile(join(out, name));
  console.log(name, chunk[0], '→', chunk.at(-1));
}
