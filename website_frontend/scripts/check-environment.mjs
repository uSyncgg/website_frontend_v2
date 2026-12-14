// Runs as `prebuild`, so a Netlify deploy missing a variable fails before it goes live instead of
// shipping a site whose map or checkout quietly breaks.
import { existsSync, readFileSync } from 'node:fs';
import tsBlankSpace from 'ts-blank-space';

// The list is TypeScript so src/config/environment.ts can type against it. Blanking its types makes it
// plain JavaScript on any Node version, which Node's own type stripping isn't.
const listSource = readFileSync(new URL('../src/config/requiredEnvironmentVariables.ts', import.meta.url), 'utf8');
const listModuleUrl = `data:text/javascript;base64,${Buffer.from(tsBlankSpace(listSource)).toString('base64')}`;
const { requiredEnvironmentVariableNames } = await import(listModuleUrl);

// The same files `react-scripts build` reads, highest priority first. A loaded file never overrides a
// variable that's already set, matching react-scripts.
const environmentFiles = ['.env.production.local', '.env.local', '.env.production', '.env'];
environmentFiles.filter((file) => existsSync(file)).forEach((file) => process.loadEnvFile(file));

const missingNames = requiredEnvironmentVariableNames.filter((name) => !process.env[name]);
if (missingNames.length > 0) {
    console.error(`Missing required environment variables: ${missingNames.join(', ')}`);
    process.exit(1);
}
console.log('Every required environment variable is set.');
