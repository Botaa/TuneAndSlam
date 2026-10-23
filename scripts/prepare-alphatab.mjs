import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
const source = new URL('../node_modules/@coderline/alphatab/', import.meta.url);
const { version } = JSON.parse(await readFile(new URL('package.json', source), 'utf8'));
const target = new URL(`../public/vendor/alphatab/${version}/`, import.meta.url);
await mkdir(target, { recursive: true });
for (const file of ['alphaTab.min.js','font','soundfont']) await cp(new URL(`dist/${file}`,source),new URL(file,target),{recursive:true});
for (const file of ['LICENSE','LICENSE.header']) await cp(new URL(file,source),new URL(file,target));
await writeFile(new URL('SOURCE.txt',target),`Unmodified @coderline/alphatab ${version}\nSource: https://github.com/CoderLine/alphaTab/tree/v${version}\nMPL-2.0; bundled font and soundfont licenses included.\n`);
console.log(`alphaTab ${version}: local player assets ready.`);
