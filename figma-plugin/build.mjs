import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { dirname } from 'path';

await build({
  entryPoints: ['figma-plugin/src/code.ts'],
  outfile: 'figma-plugin/dist/code.js',
  bundle: true,
  platform: 'browser',
  format: 'esm',
  sourcemap: true,
  logLevel: 'info'
});

const uiSrc = 'figma-plugin/src/ui.html';
const uiOut = 'figma-plugin/dist/ui.html';
await mkdir(dirname(uiOut), { recursive: true });
await writeFile(uiOut, await readFile(uiSrc));
console.log('UI copied to', uiOut);
