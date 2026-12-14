import { requiredEnvironmentVariableNames, type RequiredEnvironmentVariableName } from './requiredEnvironmentVariables';

// Each variable is read by its literal name: CRA only inlines `process.env.REACT_APP_*` written out in full.
const requiredValues: Record<RequiredEnvironmentVariableName, string | undefined> = {
    REACT_APP_API_BASE_URL: process.env.REACT_APP_API_BASE_URL,
    REACT_APP_SUPABASE_URL: process.env.REACT_APP_SUPABASE_URL,
    REACT_APP_SUPABASE_PUBLISHABLE_KEY: process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY,
    REACT_APP_STRIPE_PK: process.env.REACT_APP_STRIPE_PK,
    REACT_APP_CARTO_API_KEY: process.env.REACT_APP_CARTO_API_KEY,
};

function hasEveryValue(
    values: Record<RequiredEnvironmentVariableName, string | undefined>,
): values is Record<RequiredEnvironmentVariableName, string> {
    return requiredEnvironmentVariableNames.every((name) => values[name]);
}

if (!hasEveryValue(requiredValues)) {
    const missingNames = requiredEnvironmentVariableNames.filter((name) => !requiredValues[name]);
    throw new Error(`Missing required environment variables: ${missingNames.join(', ')}`);
}

export const environment = {
    ...requiredValues,
    REACT_APP_ADMIN_ANALYTICS_MOCK: process.env.REACT_APP_ADMIN_ANALYTICS_MOCK === 'true',
} as const;
