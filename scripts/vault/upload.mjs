// Usage: npm run vault:upload            (to Cloudflare)
//        npm run vault:upload -- --local (to the local `wrangler dev` storage, for testing)
//
// Reads private/vault.json, stamps a footer on every PDF, and uploads the documents plus a
// manifest to the Worker's DOCS storage. Old documents are removed afterwards. Passcodes are
// managed in the admin page, not here. See private.example/README.md for the folder format.
import { randomBytes } from 'node:crypto';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const privateDir = join(root, 'private');
const workerDir = join(root, 'vault-worker');
const tmp = join(privateDir, '.upload');
const local = process.argv.includes('--local');
const target = local ? '--local' : '--remote';
const GROUPS = ['cv', 'academic', 'letters'];
const WATERMARK = 'Shared for recruitment purposes only, Wael Ghazel';

const fail = msg => {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
};

function wrangler(args) {
  return execFileSync('npx', ['wrangler', ...args], { cwd: workerDir, encoding: 'utf8', shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
}

async function watermark(bytes, src) {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (pdf.isEncrypted) {
    fail(`${src} is a protected (encrypted) PDF and cannot be watermarked. Save an unprotected copy
  (e.g. print it to PDF), or set "watermark": false for this item.`);
  }
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const page of pdf.getPages()) {
    const { width } = page.getSize();
    const w = font.widthOfTextAtSize(WATERMARK, 8);
    page.drawText(WATERMARK, { x: (width - w) / 2, y: 12, size: 8, font, color: rgb(0.55, 0.55, 0.55) });
  }
  return Buffer.from(await pdf.save());
}

if (!existsSync(join(privateDir, 'vault.json'))) fail('Missing private/vault.json. See private.example/README.md.');
const source = JSON.parse(await readFile(join(privateDir, 'vault.json'), 'utf8'));

// 1. Build documents and manifest
const entries = [];
const manifest = { sections: [] };
for (const [order, section] of source.sections.entries()) {
  if (!GROUPS.includes(section.access)) fail(`Section "${section.title.en}" needs "access": one of ${GROUPS.join(', ')}.`);
  const out = { title: section.title, order, group: section.access, items: [] };
  for (const item of section.items) {
    const src = join(privateDir, item.src);
    if (!existsSync(src)) fail(`Missing file ${item.src} (listed in private/vault.json).`);
    if (item.kind !== 'pdf') fail(`Only PDFs are supported (${item.src}).`);
    let bytes = await readFile(src);
    if (item.watermark !== false) bytes = await watermark(bytes, item.src);
    if (bytes.length > 24 * 1024 * 1024) fail(`${item.src} is over 24 MB.`);
    const file = randomBytes(12).toString('hex');
    entries.push({ key: `doc:${file}`, value: bytes.toString('base64'), base64: true });
    out.items.push({ title: item.title, kind: 'pdf', file, ...(item.id ? { id: item.id } : {}), ...(item.name ? { name: item.name } : {}) });
  }
  manifest.sections.push(out);
}

// 2. Remember the documents currently online, to delete them after the new ones are in place
let old = [];
try {
  old = JSON.parse(wrangler(['kv', 'key', 'list', '--binding', 'DOCS', '--prefix', 'doc:', target]))
    .map(k => k.name);
} catch {
  // empty storage
}

// 3. Upload documents, then the manifest (so visitors never see a manifest pointing at nothing)
await mkdir(tmp, { recursive: true });
try {
  const docsFile = join(tmp, 'docs.json');
  await writeFile(docsFile, JSON.stringify(entries));
  wrangler(['kv', 'bulk', 'put', '../private/.upload/docs.json', '--binding', 'DOCS', target]);
  const manifestFile = join(tmp, 'manifest.json');
  await writeFile(manifestFile, JSON.stringify([{ key: 'manifest', value: JSON.stringify(manifest) }]));
  wrangler(['kv', 'bulk', 'put', '../private/.upload/manifest.json', '--binding', 'DOCS', target]);

  // 4. Remove documents from the previous upload
  const keep = new Set(entries.map(e => e.key));
  const stale = old.filter(k => !keep.has(k));
  if (stale.length) {
    const delFile = join(tmp, 'delete.json');
    await writeFile(delFile, JSON.stringify(stale));
    wrangler(['kv', 'bulk', 'delete', '../private/.upload/delete.json', '--binding', 'DOCS', target, '--force']);
  }
  console.log(`\n✓ Uploaded ${entries.length} document(s) ${local ? 'to local storage' : 'to Cloudflare'}; removed ${stale.length} old one(s).`);
  for (const s of manifest.sections) console.log(`  [${s.group}] ${s.title.en}: ${s.items.length}`);
} catch (err) {
  fail(`Upload failed: ${String(err.stderr || err.message).trim().split('\n').slice(-3).join(' ')}`);
} finally {
  await rm(tmp, { recursive: true, force: true });
}
