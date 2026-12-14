const originalEnvironment = process.env;

const importEnvironment = () => import('./environment');

beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnvironment };
});

afterAll(() => {
    process.env = originalEnvironment;
});

describe('environment', () => {
    it('throws on import, naming every missing required variable', async () => {
        delete process.env.REACT_APP_CARTO_API_KEY;
        process.env.REACT_APP_STRIPE_PK = '';

        await expect(importEnvironment()).rejects.toThrow(
            'Missing required environment variables: REACT_APP_STRIPE_PK, REACT_APP_CARTO_API_KEY',
        );
    });

    it('treats an unset admin analytics mock flag as off', async () => {
        delete process.env.REACT_APP_ADMIN_ANALYTICS_MOCK;

        const { environment } = await importEnvironment();

        expect(environment.REACT_APP_ADMIN_ANALYTICS_MOCK).toBe(false);
    });

    it('turns the admin analytics mock flag on when set to "true"', async () => {
        process.env.REACT_APP_ADMIN_ANALYTICS_MOCK = 'true';

        const { environment } = await importEnvironment();

        expect(environment.REACT_APP_ADMIN_ANALYTICS_MOCK).toBe(true);
    });
});
