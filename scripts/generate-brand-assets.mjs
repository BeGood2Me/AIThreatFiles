import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const svg = readFileSync(resolve('public/favicon.svg'));

function writePng(size, outPath) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    background: '#F6F4EF',
  });
  writeFileSync(resolve(outPath), resvg.render().asPng());
}

writePng(180, 'public/apple-touch-icon.png');
writePng(32, 'public/favicon-32.png');
console.log('Wrote apple-touch-icon.png and favicon-32.png');
