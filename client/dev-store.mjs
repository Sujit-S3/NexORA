// Run from the repository root: node client/dev-store.mjs (Node 22.12+).
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = fileURLToPath(new URL('./', import.meta.url));
const apiDir = fileURLToPath(new URL('../server/', import.meta.url));
const port = Number(process.env.PORT || parseEnv(readFileSync(new URL('../server/.env', import.meta.url), 'utf8')).PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid API port');
// Only pass the API address to Vite, never the server environment file.
process.chdir(root);
const frontend = await createServer({ root, server: { proxy: { '/api': { target: 'http://127.0.0.1:' + port } } } });
const api = spawn(process.execPath, ['server.js'], { cwd: apiDir, stdio: 'inherit' });
const stop = async () => {
  api.kill();
  await frontend.close();
};
api.once('exit', async (code) => { await frontend.close(); process.exitCode = code || 0; });
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, stop);
try {
  await frontend.listen();
  frontend.printUrls();
} catch (error) {
  await stop();
  throw error;
}
