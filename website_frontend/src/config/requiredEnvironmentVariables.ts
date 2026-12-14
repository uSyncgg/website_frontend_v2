// Plain data with no imports: scripts/check-environment.mjs loads this file outside the bundler.
export const requiredEnvironmentVariableNames = [
    'REACT_APP_API_BASE_URL',
    'REACT_APP_SUPABASE_URL',
    'REACT_APP_SUPABASE_PUBLISHABLE_KEY',
    'REACT_APP_STRIPE_PK',
    'REACT_APP_CARTO_API_KEY',
] as const;

export type RequiredEnvironmentVariableName = (typeof requiredEnvironmentVariableNames)[number];
