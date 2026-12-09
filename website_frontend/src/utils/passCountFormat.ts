// A pass count with no limit (a null capacity or remaining) reads as Unlimited, never as 0.
export const formatPassCount = (count: number | null) => (count === null ? 'Unlimited' : count.toLocaleString('en-US'));
