// Fails if this branch adds a JavaScript file under src/.
// Usage: npm run check:new-js [-- <target branch>], which defaults to origin/staging.
import { execFileSync } from 'node:child_process';

const target = process.argv[2] ?? 'origin/staging';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: Infinity });

const sourceFolder = `${git('rev-parse', '--show-prefix').trim()}src/`;

// No pathspec: git can only detect a rename if it sees the old path too. -l0 lifts the limit on how many it looks for.
const addedFiles = git('diff', '--find-renames', '-l0', '--diff-filter=A', '--name-only', '-z', `${target}...HEAD`)
    .split('\0')
    .filter(Boolean);
const newJavaScriptFiles = addedFiles.filter((path) => path.startsWith(sourceFolder) && /\.jsx?$/.test(path));

if (newJavaScriptFiles.length > 0) {
    console.error('New files under src/ must be TypeScript (.ts or .tsx):');
    newJavaScriptFiles.forEach((path) => console.error(`  ${path}`));
    process.exit(1);
}
console.log(`No new JavaScript files compared with ${target}.`);
