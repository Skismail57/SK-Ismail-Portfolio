import { readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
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
const roots = [
  '.',
  'Admin Panel',
  'config',
  'data',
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
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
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
