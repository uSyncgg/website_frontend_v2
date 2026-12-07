import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import prettier from 'prettier';
import { blankSourceFile } from 'ts-blank-space';
import ts from 'typescript';
import { git, gitDiffFields, targetBranch } from './git.mjs';

const isJavaScript = (path) => /\.jsx?$/.test(path);
const isTypeScript = (path) => /\.tsx?$/.test(path) && !path.endsWith('.d.ts');
const withoutExtension = (path) => path.slice(0, -extname(path).length);

function listChangedFiles(base, ...options) {
    return gitDiffFields('--relative', '--name-only', ...options, base, 'HEAD', '--', 'src');
}

function findRenames(base) {
    const fields = gitDiffFields(
        '--relative',
        '--name-status',
        '-M',
        '-l0',
        '--diff-filter=R',
        base,
        'HEAD',
        '--',
        'src',
    );
    const renames = new Map();
    for (let index = 0; index < fields.length; index += 3) {
        renames.set(fields[index + 1], fields[index + 2]);
    }
    return renames;
}

function findConversions(base) {
    const deleted = listChangedFiles(base, '--no-renames', '--diff-filter=D').filter(isJavaScript);
    const added = listChangedFiles(base, '--no-renames', '--diff-filter=A').filter(isTypeScript);
    const addedByName = new Map(added.map((path) => [withoutExtension(path), path]));
    const renames = findRenames(base);

    const conversions = [];
    for (const original of deleted) {
        // Name first, because adding many types can make a file too different for git to call it a rename.
        const converted = addedByName.get(withoutExtension(original)) ?? renames.get(original);
        if (converted && isTypeScript(converted)) {
            conversions.push({ original, converted });
        }
    }

    const paired = new Set(conversions.map(({ converted }) => converted));
    return { conversions, unpaired: added.filter((path) => !paired.has(path)) };
}

function stripTypes(source, path) {
    const scriptKind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sourceFile = ts.createSourceFile(path, source, ts.ScriptTarget.ESNext, true, scriptKind);
    const stripped = blankSourceFile(sourceFile, (node) => {
        throw new Error(`can't strip types from: ${node.getText(sourceFile)}`);
    });

    // Prettier would keep some lines that held only types as blank lines the original doesn't have.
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
            ['diff', '--no-index', '--no-color', '--no-ext-diff', '--text', 'original', 'converted'],
            {
                cwd: folder,
                encoding: 'utf8',
                maxBuffer: Infinity,
            },
        );
        // diff() only gets texts that differ, and git exits with 1 for those.
        if (result.status !== 1) {
            throw new Error(`git diff failed: ${result.error?.message ?? result.stderr}`);
        }
        return result.stdout.slice(result.stdout.indexOf('@@'));
    } finally {
        rmSync(folder, { recursive: true });
    }
}

async function formatBoth(base, { original, converted }) {
    const before = await format(git('show', `${base}:./${original}`), original);
    const after = await format(stripTypes(git('show', `HEAD:./${converted}`), converted), original);
    return { before, after };
}

if (git('status', '--porcelain', '--', 'src').trim() !== '') {
    console.error('Commit your changes under src/ first: this check only reads commits.');
    process.exit(1);
}

const base = git('merge-base', targetBranch, 'HEAD').trim();
const { conversions, unpaired } = findConversions(base);

const counts = { identical: 0, different: 0, failed: 0 };
for (const conversion of conversions) {
    const label = `${conversion.original} -> ${conversion.converted}`;
    try {
        const { before, after } = await formatBoth(base, conversion);
        if (before === after) {
            console.log(`identical  ${label}`);
            counts.identical += 1;
        } else {
            console.log(`DIFFERENT  ${label}\n\n${diff(before, after)}`);
            counts.different += 1;
        }
    } catch (error) {
        console.log(`FAILED     ${label}\n\nCouldn't compare: ${error.message}\n`);
        counts.failed += 1;
    }
}
unpaired.forEach((path) => console.log(`not checked (no original JavaScript file)  ${path}`));

console.log(
    `${conversions.length} converted since ${targetBranch}: ${counts.identical} identical, ${counts.different} different, ${counts.failed} failed.`,
);
process.exitCode = counts.identical === conversions.length ? 0 : 1;
