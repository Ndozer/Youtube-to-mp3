import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dependencies = resolve(process.argv[2] || '.pages-deps/node_modules');
const output = resolve('dist');

await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });
const index = resolve(output, 'index.html');
const html = (await readFile(index, 'utf8')).replace('<html lang="en">', '<html lang="en" data-converter="browser">');
await writeFile(index, html);
await cp(resolve(dependencies, '@ffmpeg/ffmpeg/dist/esm'), resolve(output, 'vendor/ffmpeg'), { recursive: true });
await cp(resolve(dependencies, '@ffmpeg/core/dist/esm'), resolve(output, 'vendor/core'), { recursive: true });
await writeFile(resolve(output, '.nojekyll'), '');
