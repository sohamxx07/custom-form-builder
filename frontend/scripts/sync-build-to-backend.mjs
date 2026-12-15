import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const backendPublicDir = path.resolve(frontendRoot, '..', 'backend', 'public');

if (!fs.existsSync(distDir)) {
  console.error(`[build-sync] Frontend build directory not found: ${distDir}`);
  process.exit(1);
}

fs.rmSync(backendPublicDir, { recursive: true, force: true });
fs.mkdirSync(backendPublicDir, { recursive: true });
fs.cpSync(distDir, backendPublicDir, { recursive: true });

console.log(`[build-sync] Copied frontend build assets to ${backendPublicDir}`);
