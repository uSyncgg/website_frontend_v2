import { act } from '@testing-library/react';

// Lets loads and saves still in flight finish inside act(), for tests that don't otherwise wait
// for them. Without it they land mid-teardown and React logs a "not wrapped in act" error.
export const settle = () =>
    act(async () => {
        await Promise.resolve();
    });

// For a page that loads one thing after another, such as the account and then its events.
export const settleAll = async () => {
    for (let load = 0; load < 6; load += 1) await settle();
};

// For fake timers. In steps, because polling only schedules its next check once the last one answers.
export const passSeconds = async (seconds: number) => {
    for (let second = 0; second < seconds; second += 1) {
        await act(async () => {
            jest.advanceTimersByTime(1000);
        });
    }
};
