// Shows whether converting files to TypeScript changed anything besides types. Reads commits, not uncommitted edits.
// Usage: npm run check:conversion [-- <target branch>], which defaults to origin/staging.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import prettier from 'prettier';
import { blankSourceFile } from 'ts-blank-space';
import ts from 'typescript';

const target = process.argv[2] ?? 'origin/staging';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: Infinity });

const isJavaScript = (path) => /\.jsx?$/.test(path);
const isTypeScript = (path) => /\.tsx?$/.test(path) && !path.endsWith('.d.ts');
const withoutExtension = (path) => path.slice(0, -extname(path).length);

function listChangedFiles(base, ...options) {
    return git('diff', '--relative', '--name-only', '-z', ...options, base, 'HEAD', '--', 'src')
        .split('\0')
        .filter(Boolean);
}

function findRenames(base) {
    const fields = git(
        'diff',
        '--relative',
        '--name-status',
        '-z',
        '-M',
        '-l0',
        '--diff-filter=R',
        base,
        'HEAD',
        '--',
        'src',
    )
        .split('\0')
        .filter(Boolean);
    const originals = new Map();
    for (let index = 0; index < fields.length; index += 3) {
        originals.set(fields[index + 2], fields[index + 1]);
    }
    return originals;
}

// Pairs by name first: adding many types can make a file too different for git to call it a rename.
function findConversions(base) {
    const deleted = listChangedFiles(base, '--no-renames', '--diff-filter=D').filter(isJavaScript);
    const added = listChangedFiles(base, '--no-renames', '--diff-filter=A').filter(isTypeScript);
    const deletedByName = new Map(deleted.map((path) => [withoutExtension(path), path]));
    const renames = findRenames(base);

    const conversions = [];
    const unpaired = [];
    for (const converted of added) {
        const original = deletedByName.get(withoutExtension(converted)) ?? renames.get(converted);
        if (original && isJavaScript(original)) {
            conversions.push({ original, converted });
        } else {
            unpaired.push(converted);
        }
    }
    return { conversions, unpaired };
}

function stripTypes(source, path) {
    const scriptKind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sourceFile = ts.createSourceFile(path, source, ts.ScriptTarget.ESNext, true, scriptKind);
    const stripped = blankSourceFile(sourceFile, (node) => {
        throw new Error(`can't strip types from: ${node.getText(sourceFile)}`);
    });

    // Drop lines that held only types. Prettier would keep some of them as blank lines the original doesn't have.
    const sourceLines = source.split('\n');
    return stripped
        .split('\n')
        .filter((line, index) => line.trim() !== '' || sourceLines[index].trim() === '')
        .join('\n');
}

async function format(source, path) {
    const config = await prettier.resolveConfig(path);
    // A type can make an object wrap, and by default Prettier keeps it wrapped once the type is gone.
    return prettier.format(source, { ...config, filepath: path, objectWrap: 'collapse' });
}

function diff(before, after) {
    const folder = mkdtempSync(join(tmpdir(), 'check-conversion-'));
    try {
        writeFileSync(join(folder, 'original'), before);
        writeFileSync(join(folder, 'converted'), after);
        const result = spawnSync(
            'git',
            ['diff', '--no-index', '--no-color', '--no-ext-diff', 'original', 'converted'],
            {
                cwd: folder,
                encoding: 'utf8',
                maxBuffer: Infinity,
            },
        );
        return result.stdout.slice(result.stdout.indexOf('@@'));
    } finally {
        rmSync(folder, { recursive: true });
    }
}

async function compare(base, { original, converted }) {
    try {
        const before = await format(git('show', `${base}:./${original}`), original);
        const after = await format(stripTypes(git('show', `HEAD:./${converted}`), converted), original);
        return before === after ? '' : diff(before, after);
    } catch (error) {
        return `Couldn't compare: ${error.message}\n`;
    }
}

if (git('status', '--porcelain', '--', 'src').trim() !== '') {
    console.error('Commit your changes under src/ first: this check only reads commits.');
    process.exit(1);
}

const base = git('merge-base', target, 'HEAD').trim();
const { conversions, unpaired } = findConversions(base);

let differenceCount = 0;
for (const conversion of conversions) {
    const difference = await compare(base, conversion);
    console.log(`${difference ? 'DIFFERENT' : 'identical'}  ${conversion.original} -> ${conversion.converted}`);
    if (difference) {
        differenceCount += 1;
        console.log(`\n${difference}`);
    }
}
unpaired.forEach((path) => console.log(`not checked (no original JavaScript file)  ${path}`));

console.log(
    `${conversions.length} converted since ${target}: ${conversions.length - differenceCount} identical, ${differenceCount} different.`,
);
process.exitCode = differenceCount > 0 ? 1 : 0;
