import { act } from '@testing-library/react';

// Lets loads and saves still in flight finish inside act(), for tests that don't otherwise wait
// for them. Without it they land mid-teardown and React logs a "not wrapped in act" error.
export const settle = () => act(async () => { await Promise.resolve(); });
