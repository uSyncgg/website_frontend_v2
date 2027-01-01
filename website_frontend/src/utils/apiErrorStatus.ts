// Checked by hand, not with axios.isAxiosError: callers also get plain { response: { status } } rejections.
export function apiErrorStatus(err: unknown): number | undefined {
    if (typeof err !== 'object' || err === null || !('response' in err)) return undefined;
    const { response } = err;
    if (typeof response !== 'object' || response === null || !('status' in response)) return undefined;
    return typeof response.status === 'number' ? response.status : undefined;
}

/** Whether what was asked for may have happened all the same: no answer came, or the server failed on the way. */
export const isUnanswered = (err: unknown): boolean => {
    const status = apiErrorStatus(err);
    return status === undefined || status >= 500;
};
