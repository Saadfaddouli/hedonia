import fs from 'node:fs';

const src = 'public/images/hedonia-Logo.svg';
let svg = fs.readFileSync(src, 'utf8');

// Kill solid white plates (full-bleed + square lockup plate)
svg = svg.replace(/<path fill="#ffffff" d="M891-81v972H-81V-81h972z"\/>\s*/g, '');
svg = svg.replace(
  /<path d="M103\.29 103\.29h603\.42v603\.42H103\.29Zm[\s\S]*?" fill="#ffffff"\/>\s*/g,
  '',
);
// Kill white letter counters — holes must be transparent, not white plugs
svg = svg.replace(/<path[^>]*fill="#ffffff"[^>]*\/>\s*/g, '');

function crop(svgIn, viewBox, width, height, out) {
  const next = svgIn
    .replace(/viewBox="[^"]+"/, `viewBox="${viewBox}"`)
    .replace(/width="1080"/, `width="${width}"`)
    .replace(/height="1080"/, `height="${height}"`)
    .replace(/data-bbox="[^"]+"/, `data-bbox="${viewBox}"`);
  fs.writeFileSync(out, next);
  console.log('wrote', out, 'whiteLeft=', (next.match(/fill="#ffffff"/g) || []).length);
}

crop(svg, '126.86 462 556.29 168', 649, 196, 'public/images/hedonia-lockup.svg');
