import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const entries = ['index.html', 'wp-content'];

async function checkFiles(file) {
  const content = await readFile(file);
  if (content.subarray(0, 100).toString().startsWith('version https://git-lfs.github.com/spec/v1')) {
    throw new Error(`Missing Git LFS asset: ${path.relative(root, file)}. Run git lfs pull first.`);
  }
}

async function validate(entry) {
  const absolute = path.join(root, entry);
  if (entry === 'index.html') return checkFiles(absolute);
  for (const item of await readdir(absolute, { withFileTypes: true })) {
    const next = path.join(entry, item.name);
    if (item.isSymbolicLink()) throw new Error(`Unexpected symlink: ${next}`);
    if (item.isDirectory()) await validate(next);
    else await checkFiles(path.join(root, next));
  }
}

for (const entry of entries) await validate(entry);

// Only the fixed dist directory inside this project is replaced.
if (path.dirname(output) !== path.resolve(root) || path.basename(output) !== 'dist') {
  throw new Error('Invalid build output directory');
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const entry of entries) {
  await cp(path.join(root, entry), path.join(output, entry), { recursive: true });
}
console.log('Built static website in dist/ (index.html + wp-content/).');
