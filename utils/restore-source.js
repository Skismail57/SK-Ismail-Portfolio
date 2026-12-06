#!/usr/bin/env node
/**
 * Restore the portfolio source files that were removed during the
 * "blank black-hole theme" reset.
 *
 * The reset backed up index.html / style.css / gallery.css to BOTH:
 *   - a local folder:  backups/portfolio-source-<timestamp>/
 *   - MongoDB:         portfolio_source_backups  (one document per backup)
 *
 * Usage (run from the project root):
 *   node utils/restore-source.js                      # restore newest MongoDB backup
 *   node utils/restore-source.js --list               # list all backups (mongo + local + snapshots)
 *   node utils/restore-source.js --mongo <name>       # restore a specific MongoDB backup by name
 *   node utils/restore-source.js --local <folder>     # restore from backups/<folder>
 *
 * Before writing, the CURRENT files are snapshotted into
 * backups/restore-snapshot-<timestamp>/ so nothing is ever lost.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

const ROOT = path.join(__dirname, '..');
const BACKUP_DIR = path.join(ROOT, 'backups');
const COLLECTION = 'portfolio_source_backups';
const FILES = ['index.html', 'style.css', 'gallery.css'];

try {
  require('dotenv').config({ path: path.join(ROOT, '.env') });
} catch (_) {
  /* dotenv optional */
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/portfolio';

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function snapshotCurrent() {
  const dir = path.join(BACKUP_DIR, `restore-snapshot-${timestamp()}`);
  const present = FILES.filter((f) => fs.existsSync(path.join(ROOT, f)));
  if (present.length === 0) return null;
  fs.mkdirSync(dir, { recursive: true });
  for (const file of present) {
    fs.copyFileSync(path.join(ROOT, file), path.join(dir, file));
  }
  return dir;
}

function writeFiles(files, source) {
  let written = 0;
  for (const [name, content] of Object.entries(files)) {
    if (typeof content !== 'string') continue;
    fs.writeFileSync(path.join(ROOT, name), content, 'utf8');
    console.log(`  restored  ${name}`);
    written += 1;
  }
  console.log(`\nDone. ${written} file(s) restored from ${source} -> ${ROOT}`);
}

function listLocalBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((d) => fs.statSync(path.join(BACKUP_DIR, d)).isDirectory());
}

async function withMongo(fn) {
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  try {
    return await fn(client.db().collection(COLLECTION));
  } finally {
    await client.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const has = (flag) => args.includes(flag);
  const valueOf = (flag) => {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
  };

  if (has('--list')) {
    let mongoDocs = [];
    try {
      mongoDocs = await withMongo((col) =>
        col.find({}, { projection: { name: 1, createdAt: 1 } }).sort({ createdAt: -1 }).toArray()
      );
    } catch (err) {
      console.log(`(MongoDB unavailable: ${err.message})`);
    }

    console.log('MongoDB backups:');
    if (mongoDocs.length === 0) console.log('  (none)');
    for (const doc of mongoDocs) {
      console.log(`  ${doc.name}   [${new Date(doc.createdAt).toISOString()}]`);
    }

    console.log('\nLocal backups (backups/):');
    const local = listLocalBackups();
    if (local.length === 0) console.log('  (none)');
    for (const dir of local) console.log(`  ${dir}`);

    return;
  }

  const localFolder = valueOf('--local');
  if (localFolder) {
    const dir = path.join(BACKUP_DIR, localFolder);
    if (!fs.existsSync(dir)) {
      throw new Error(`Local backup not found: ${dir}`);
    }
    const files = {};
    for (const file of FILES) {
      const p = path.join(dir, file);
      if (fs.existsSync(p)) files[file] = fs.readFileSync(p, 'utf8');
    }
    const snap = snapshotCurrent();
    if (snap) console.log(`Snapshot of current files: ${snap}`);
    writeFiles(files, dir);
    return;
  }

  const mongoName = valueOf('--mongo');
  const doc = await withMongo((col) => {
    if (mongoName) return col.findOne({ name: mongoName });
    return col.find({}).sort({ createdAt: -1 }).limit(1).next();
  });

  if (!doc) {
    throw new Error(
      mongoName
        ? `MongoDB backup not found: ${mongoName}`
        : `No backups found in "${COLLECTION}". Try: node utils/restore-source.js --list`
    );
  }

  const snap = snapshotCurrent();
  if (snap) console.log(`Snapshot of current files: ${snap}`);
  console.log(`Restoring MongoDB backup: ${doc.name}`);
  writeFiles(doc.files || {}, `MongoDB ${COLLECTION}/${doc.name}`);
}

main().catch((err) => {
  console.error(`\nRestore failed: ${err.message}`);
  process.exit(1);
});
