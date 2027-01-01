import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = join(rootDir, 'dist');
const unpackedDir = join(distDir, 'unpacked');

const manifest = JSON.parse(readFileSync(join(rootDir, 'manifest.json'), 'utf8'));
const version = manifest.version || '1.0.0';
const zipName = `todo-recall-v${version}.zip`;
const zipPath = join(distDir, zipName);

// Strict allowlist for Chrome Web Store package (excludes GIFs, icon.py, CSV sample, tests, node_modules, docs)
const INCLUDE_PATHS = [
    'manifest.json',
    'background.html',
    'css',
    'js',
    'locales',
    'src/icon16.png',
    'src/icon48.png',
    'src/icon128.png',
];

rmSync(unpackedDir, { recursive: true, force: true });
rmSync(zipPath, { force: true });
mkdirSync(unpackedDir, { recursive: true });

for (const relPath of INCLUDE_PATHS) {
    const src = join(rootDir, relPath);
    if (!existsSync(src)) {
        throw new Error(`Required extension file or directory missing: ${relPath}`);
    }
    const dest = join(unpackedDir, relPath);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(src, dest, { recursive: true });
}

try {
    execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: unpackedDir, stdio: 'inherit' });
} catch {
    // Fallback to Python stdlib zipfile if `zip` CLI is unavailable
    execFileSync(
        'python3',
        [
            '-c',
            `
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for dirpath, _, filenames in os.walk(src):
        for fname in filenames:
            full = os.path.join(dirpath, fname)
            zf.write(full, os.path.relpath(full, src))
`,
            unpackedDir,
            zipPath,
        ],
        { stdio: 'inherit' }
    );
}

console.log(`Built ${zipPath}`);
