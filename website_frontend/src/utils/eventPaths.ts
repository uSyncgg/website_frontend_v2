export const buildEventPath = (prefix: string, rawPath: string) => {
    const normalized = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    return `${prefix}${normalized}`;
};
