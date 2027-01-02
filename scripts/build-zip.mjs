import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = join(rootDir, 'dist');

const args = process.argv.slice(2);
const targetArg = args.find((arg) => arg.startsWith('--target='));
const target = targetArg ? targetArg.split('=')[1].toLowerCase() : 'chrome';

if (!['chrome', 'edge', 'firefox'].includes(target)) {
    throw new Error(`Unsupported target "${target}". Use chrome, edge, or firefox.`);
}

const isFirefox = target === 'firefox';
const manifestSourcePath = isFirefox
    ? join(rootDir, 'manifest', 'firefox', 'manifest.json')
    : join(rootDir, 'manifest.json');

const manifestRaw = readFileSync(manifestSourcePath, 'utf8');
const manifest = JSON.parse(manifestRaw);
const version = manifest.version || '1.0.0';

const unpackedDir = join(distDir, isFirefox ? 'unpacked-firefox' : 'unpacked');
const zipName = isFirefox
    ? `todo-recall-v${version}-firefox.zip`
    : `todo-recall-v${version}.zip`;
const zipPath = join(distDir, zipName);

// Strict allowlist for store packages (excludes GIFs, icon.py, tests, node_modules, docs)
const INCLUDE_PATHS = [
    'background.html',
    'donate.html',
    'css',
    'js',
    'locales',
    'Import me.csv',
    'src/donate-binance-qr.png',
    'src/icon16.png',
    'src/icon48.png',
    'src/icon128.png',
];

rmSync(unpackedDir, { recursive: true, force: true });
rmSync(zipPath, { force: true });
mkdirSync(unpackedDir, { recursive: true });

// Place validated manifest.json at the exact root of the package
writeFileSync(join(unpackedDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

for (const relPath of INCLUDE_PATHS) {
    const src = join(rootDir, relPath);
    if (!existsSync(src)) {
        throw new Error(`Required extension file or directory missing: ${relPath}`);
    }
    const dest = join(unpackedDir, relPath);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(src, dest, { recursive: true });
}

// Create a clean, flat-root, deflate-compressed ZIP with manifest.json FIRST and NO empty directory entries
execFileSync(
    'python3',
    [
        '-c',
        `
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
files = []
for dirpath, _, filenames in os.walk(src):
    for fname in filenames:
        full = os.path.join(dirpath, fname)
        rel = os.path.relpath(full, src).replace(os.sep, '/')
        files.append((rel, full))
files.sort(key=lambda item: (0 if item[0] == 'manifest.json' else 1, item[0]))
with zipfile.ZipFile(out, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for rel, full in files:
        zf.write(full, rel)
with zipfile.ZipFile(out, 'r') as zf:
    names = zf.namelist()
    assert names[0] == 'manifest.json', f'Expected manifest.json first, got {names[0]}'
    assert all(not n.endswith('/') for n in names), 'ZIP must not contain empty directory entries'
    print(f'Verified {len(names)} files with manifest.json at root first.')
`,
        unpackedDir,
        zipPath,
    ],
    { stdio: 'inherit' }
);

console.log(`Built ${zipPath} (target: ${isFirefox ? 'firefox' : 'chrome/edge'})`);
console.log(`Unpacked folder ready to load: ${unpackedDir}`);
