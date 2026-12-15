// React renders these into <head>, outside what Testing Library's queries reach.
export const pageSeo = () => ({
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.getAttribute('content'),
    canonicalUrl: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
});
