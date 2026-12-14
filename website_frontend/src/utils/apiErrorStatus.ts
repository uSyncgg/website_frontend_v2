// Checked by hand, not with axios.isAxiosError: callers also get plain { response: { status } } rejections.
export function apiErrorStatus(err: unknown): number | undefined {
    if (typeof err !== 'object' || err === null || !('response' in err)) return undefined;
    const { response } = err;
    if (typeof response !== 'object' || response === null || !('status' in response)) return undefined;
    return typeof response.status === 'number' ? response.status : undefined;
}
