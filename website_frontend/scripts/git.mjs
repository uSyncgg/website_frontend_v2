import { execFileSync } from 'node:child_process';

export const targetBranch = process.argv[2] ?? 'origin/staging';

export function git(...args) {
    return execFileSync('git', args, { encoding: 'utf8', maxBuffer: Infinity });
}

export function gitDiffFields(...args) {
    return git('diff', '-z', ...args)
        .split('\0')
        .filter(Boolean);
}
