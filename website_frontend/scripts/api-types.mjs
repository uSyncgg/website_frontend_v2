// Keeps the frontend's API types in step with the backend's OpenAPI schema.
//   pull [source]: copies the schema from backend staging (or a URL or local file) and regenerates the types.
//   check: fails if the committed types don't match the committed schema copy. Never reads the backend.
import { readFile, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const STAGING_SCHEMA_URL =
    'https://raw.githubusercontent.com/uSyncgg/website_backend_v2/staging/usync_backend/openapi.json';
const SCHEMA_COPY = new URL('../openapi.json', import.meta.url);
const GENERATED_TYPES = new URL('../src/types/api.generated.ts', import.meta.url);
const HEADER =
    '// Generated from openapi.json by `npm run api:pull`. Do not edit: CI fails if this drifts from the schema.\n\n';

async function generateTypes(schemaText) {
    const ast = await openapiTS(JSON.parse(schemaText), { silent: true });
    return HEADER + astToString(ast);
}

async function readSchema(source) {
    if (/^https?:\/\//.test(source)) {
        const response = await fetch(source);
        if (!response.ok) throw new Error(`Fetching ${source} failed: ${response.status} ${response.statusText}`);
        return response.text();
    }
    return readFile(source, 'utf8');
}

async function pull(source) {
    const schemaText = await readSchema(source);
    // Generate before writing, so a bad schema leaves both committed files untouched.
    const types = await generateTypes(schemaText);
    await writeFile(SCHEMA_COPY, schemaText);
    await writeFile(GENERATED_TYPES, types);
    console.log(`Copied the API schema from ${source} and regenerated src/types/api.generated.ts.`);
}

async function check() {
    const expected = await generateTypes(await readFile(SCHEMA_COPY, 'utf8'));
    const committed = await readFile(GENERATED_TYPES, 'utf8');
    if (committed !== expected) {
        console.error('src/types/api.generated.ts does not match openapi.json.');
        console.error('Regenerate it from the committed copy with `npm run api:pull -- openapi.json`.');
        process.exit(1);
    }
    console.log('src/types/api.generated.ts matches openapi.json.');
}

const [command, source = STAGING_SCHEMA_URL] = process.argv.slice(2);
if (command === 'pull') await pull(source);
else if (command === 'check') await check();
else {
    console.error('Usage: node scripts/api-types.mjs pull [schema path or URL] | check');
    process.exit(1);
}
