import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'api', 'openapi');
const contractPath = path.join(root, 'docs', 'api', 'CONTRACT.md');

async function loadEnv() {
  const values = {};

  try {
    const contents = await readFile(path.join(root, '.env'), 'utf8');

    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);

      if (!match || match[2].startsWith('#')) {
        continue;
      }

      values[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  } catch {
    throw new Error('No .env found. Copy .env.example to .env and set the OPENAPI_* URLs.');
  }

  return values;
}

async function fetchSpec(url, filePath) {
  let json;

  if (filePath) {
    json = JSON.parse(await readFile(filePath, 'utf8'));
  } else {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
    }

    json = await response.json();
  }

  if (!json.openapi || !json.paths) {
    throw new Error(`${filePath || url} does not look like an OpenAPI document.`);
  }

  return json;
}

const env = { ...(await loadEnv()), ...process.env };
const sources = [
  ['staff.json', env.OPENAPI_STAFF_URL, env.OPENAPI_STAFF_FILE],
  ['renter.json', env.OPENAPI_RENTER_URL, env.OPENAPI_RENTER_FILE],
  ['platform.json', env.OPENAPI_PLATFORM_URL, env.OPENAPI_PLATFORM_FILE],
  ['webhooks.json', env.OPENAPI_WEBHOOKS_URL, env.OPENAPI_WEBHOOKS_FILE],
].filter(([, url, file]) => Boolean(url || file));

if (sources.length < 3) {
  throw new Error('Set OPENAPI_STAFF_URL, OPENAPI_RENTER_URL and OPENAPI_PLATFORM_URL in .env (or the matching *_FILE paths).');
}

await mkdir(outDir, { recursive: true });

const rows = [];

for (const [file, url, filePath] of sources) {
  const json = await fetchSpec(url, filePath);
  const contents = `${JSON.stringify(json, null, 2)}\n`;
  await writeFile(path.join(outDir, file), contents, 'utf8');

  const hash = createHash('sha256').update(contents).digest('hex').slice(0, 16);
  const source = url ?? 'local export';
  rows.push(`| ${file} | ${Object.keys(json.paths).length} | \`${hash}\` | ${source} |`);
  if (filePath) console.log(`${file}: read from ${filePath}`);
}

const report = `# Frontend API contract

Synced from the live backend by \`npm run api:sync\`. AI assistants should read
these local files plus \`docs/api/_conventions.md\`, not a network URL.

- Backend commit: \`${env.BACKEND_COMMIT || 'unknown'}\`
- Synced at: ${new Date().toISOString()}

| File | Paths | SHA-256 (first 16) | Source |
|------|-------|--------------------|--------|
${rows.join('\n')}

Re-run \`npm run api:sync\` after a backend contract release, then commit the
updated files.
`;

await writeFile(contractPath, report, 'utf8');
console.log(`Synced ${sources.length} OpenAPI documents into docs/api/openapi/.`);
