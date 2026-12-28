import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const DIST_DIR = path.resolve('dist');
const MANIFEST_PATH = path.join(DIST_DIR, '.vite', 'manifest.json');
const ENTRY_JS_GZIP_BUDGET = 75 * 1024;
const ENTRY_CSS_GZIP_BUDGET = 15 * 1024;

async function readManifest() {
  try {
    return JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
  } catch (error) {
    throw new Error(`Unable to read Vite manifest at ${MANIFEST_PATH}: ${error.message}`);
  }
}

function findEntry(manifest) {
  const entries = Object.entries(manifest).filter(([, chunk]) => chunk.isEntry);
  if (entries.length !== 1) {
    throw new Error(`Expected exactly one entry chunk, found ${entries.length}`);
  }
  return entries[0];
}

function collectInitialChunks(manifest, entryKey) {
  const initial = new Set();
  const visit = (key) => {
    if (initial.has(key)) return;
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Manifest references missing chunk "${key}"`);
    initial.add(key);
    for (const importedKey of chunk.imports || []) {
      visit(importedKey);
    }
  };

  visit(entryKey);
  return [...initial].map((key) => manifest[key]);
}

async function gzipSize(relativeFile) {
  const buffer = await readFile(path.join(DIST_DIR, relativeFile));
  return gzipSync(buffer).byteLength;
}

function assertAboutIsDynamic(manifest) {
  const dynamicAbout = Object.entries(manifest).find(([key, chunk]) => {
    const chunkName = `${key} ${chunk.name || ''} ${chunk.src || ''} ${chunk.file || ''}`;
    return chunk.isDynamicEntry && /About\.jsx|About/i.test(chunkName);
  });

  if (!dynamicAbout) {
    throw new Error('Expected About to be emitted as a separate dynamic chunk');
  }
}

const manifest = await readManifest();
const [entryKey] = findEntry(manifest);
const initialChunks = collectInitialChunks(manifest, entryKey);
const jsFiles = initialChunks.map((chunk) => chunk.file).filter((file) => file.endsWith('.js'));
const cssFiles = [...new Set(initialChunks.flatMap((chunk) => chunk.css || []))];

assertAboutIsDynamic(manifest);

const jsGzipBytes = (await Promise.all(jsFiles.map(gzipSize))).reduce((total, bytes) => total + bytes, 0);
const cssGzipBytes = (await Promise.all(cssFiles.map(gzipSize))).reduce((total, bytes) => total + bytes, 0);

console.log(`Initial JS gzip: ${jsGzipBytes} bytes (budget ${ENTRY_JS_GZIP_BUDGET})`);
console.log(`Initial CSS gzip: ${cssGzipBytes} bytes (budget ${ENTRY_CSS_GZIP_BUDGET})`);
console.log(`Initial JS files: ${jsFiles.join(', ') || '(none)'}`);
console.log(`Initial CSS files: ${cssFiles.join(', ') || '(none)'}`);

let failed = false;
if (jsGzipBytes > ENTRY_JS_GZIP_BUDGET) {
  console.error(`Initial JS gzip exceeds budget by ${jsGzipBytes - ENTRY_JS_GZIP_BUDGET} bytes`);
  failed = true;
}
if (cssGzipBytes > ENTRY_CSS_GZIP_BUDGET) {
  console.error(`Initial CSS gzip exceeds budget by ${cssGzipBytes - ENTRY_CSS_GZIP_BUDGET} bytes`);
  failed = true;
}

if (failed) {
  process.exitCode = 1;
}
