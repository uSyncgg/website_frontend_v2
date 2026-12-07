import { git, gitDiffFields, targetBranch } from './git.mjs';

const sourceFolder = `${git('rev-parse', '--show-prefix').trim()}src/`;

// No pathspec, because git can only detect a rename if it sees the old path too.
// -l0, because git stops looking for renames in large diffs.
const addedFiles = gitDiffFields('--find-renames', '-l0', '--diff-filter=A', '--name-only', `${targetBranch}...HEAD`);
const newJavaScriptFiles = addedFiles.filter((path) => path.startsWith(sourceFolder) && /\.jsx?$/.test(path));

if (newJavaScriptFiles.length > 0) {
    console.error('New files under src/ must be TypeScript (.ts or .tsx):');
    newJavaScriptFiles.forEach((path) => console.error(`  ${path}`));
    process.exit(1);
}
console.log(`No new JavaScript files compared with ${targetBranch}.`);
