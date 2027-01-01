import { readdir, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const excluded = new Set([
  '.git',
  'backups',
  'node_modules',
  'vendor',
  'unplugged',
  'unplugged-404-v1.0.0',
  '404 Unplugged',
  'Animated Login Lamp'
]);

// `node --check` parses a .js file as CommonJS unless the nearest package.json
// declares "type": "module" — which this repo cannot do, because the whole
// Admin Panel/ backend is CommonJS. three-scenes.js is only ever loaded by the
// browser as a module (the <script type="module"> in index.html imports it),
// so it is checked with the ESM goal instead: its source is fed to --check over
// stdin, which is the one form of `--check` that honours --input-type.
const ESM_FILES = new Set(['three-scenes.js']);

const roots = [
  '.',
  'Admin Panel',
  'migrations',
  'models',
  'scripts',
  'utils'
];

async function collect(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) files.push(...await collect(join(directory, entry.name)));
    } else if (/\.(?:c|m)?js$/.test(entry.name)) {
      files.push(join(directory, entry.name));
    }
  }
  return files;
}

const files = [];
for (const sourceRoot of roots) {
  const absolute = join(root, sourceRoot);
  if (sourceRoot === '.') {
    for (const entry of await readdir(absolute, { withFileTypes: true })) {
      if (entry.isFile() && /\.(?:c|m)?js$/.test(entry.name)) files.push(join(absolute, entry.name));
    }
  } else {
    files.push(...await collect(absolute));
  }
}

const uniqueFiles = [...new Set(files)].sort();
const failures = [];
for (const file of uniqueFiles) {
  const asModule = ESM_FILES.has(relative(root, file));
  try {
    execFileSync(
      process.execPath,
      asModule ? ['--input-type=module', '--check', '-'] : ['--check', file],
      { stdio: 'pipe', input: asModule ? await readFile(file) : undefined }
    );
  } catch (error) {
    failures.push(`${file}\n${error.stderr?.toString() || error.stdout?.toString() || error.message}`);
  }
}

if (failures.length) {
  console.error(`Syntax check failed for ${failures.length} of ${uniqueFiles.length} files:\n\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Syntax check passed for ${uniqueFiles.length} JavaScript files.`);
}
