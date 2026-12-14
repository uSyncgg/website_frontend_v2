import { spawnSync } from 'child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

const scriptPath = resolve(__dirname, '../../scripts/check-environment.mjs');

const completeEnvironment = {
    REACT_APP_API_BASE_URL: 'http://api.test',
    REACT_APP_SUPABASE_URL: 'http://supabase.test',
    REACT_APP_SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key',
    REACT_APP_STRIPE_PK: 'pk_test_dummy',
    REACT_APP_CARTO_API_KEY: 'test-carto-key',
};

let workingFolder: string;

beforeEach(() => {
    // No .env files here, so a developer's own .env can't fill in what a test removes.
    workingFolder = mkdtempSync(join(tmpdir(), 'check-environment-'));
});

afterEach(() => {
    rmSync(workingFolder, { recursive: true, force: true });
});

const runCheck = (environment: Record<string, string>) =>
    spawnSync(process.execPath, [scriptPath], {
        cwd: workingFolder,
        // Not inherited, so the test runner's own REACT_APP_* values can't leak in. CRA's types require
        // NODE_ENV and PUBLIC_URL on any process environment.
        env: { PATH: process.env.PATH, NODE_ENV: 'production', PUBLIC_URL: '', ...environment },
        encoding: 'utf8',
    });

describe('prebuild environment check', () => {
    it('fails and names a removed required variable', () => {
        const { REACT_APP_CARTO_API_KEY, ...withoutCartoKey } = completeEnvironment;

        const result = runCheck(withoutCartoKey);

        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('REACT_APP_CARTO_API_KEY');
    });

    it('passes with every required variable set', () => {
        const result = runCheck(completeEnvironment);

        expect(result.stderr).toBe('');
        expect(result.status).toBe(0);
    });

    it('reads variables from .env files the way the build does', () => {
        const { REACT_APP_CARTO_API_KEY, ...withoutCartoKey } = completeEnvironment;
        writeFileSync(join(workingFolder, '.env.local'), `REACT_APP_CARTO_API_KEY=${REACT_APP_CARTO_API_KEY}\n`);

        const result = runCheck(withoutCartoKey);

        expect(result.stderr).toBe('');
        expect(result.status).toBe(0);
    });
});
