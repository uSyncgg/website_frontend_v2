import { readFileSync } from 'fs';
import { resolve } from 'path';

// A game page missing from the redirects 404s on a full page load, and one missing from the sitemap or react-snap's
// prerender list is invisible to search engines. None of that shows up in development.

const GAME_PAGES = [
    '/games/call-of-duty',
    '/games/call-of-duty/leagues',
    '/games/call-of-duty/lans',
    '/games/call-of-duty/wagers',
    '/games/call-of-duty/head-to-head',
    '/games/CS2',
    '/games/CS2/leagues',
    '/games/CS2/wagers',
    '/games/CS2/head-to-head',
    '/games/halo',
    '/games/halo/leagues',
    '/games/halo/lans',
    '/games/halo/wagers',
    '/games/halo/head-to-head',
    '/games/LoL',
    '/games/LoL/leagues',
    '/games/LoL/lans',
    '/games/LoL/wagers',
    '/games/LoL/head-to-head',
    '/games/RocketLeague',
    '/games/RocketLeague/leagues',
    '/games/RocketLeague/wagers',
    '/games/RocketLeague/head-to-head',
    '/games/Valorant',
    '/games/Valorant/leagues',
    '/games/Valorant/wagers',
    '/games/Valorant/head-to-head',
    '/games/warzone',
    '/games/warzone/leagues',
    '/games/warzone/lans',
    '/games/warzone/wagers',
    '/games/warzone/head-to-head',
];

// LAN detail pages live under /lans, whichever game they're for.
const PAGES_WITH_DETAIL_PAGES = GAME_PAGES.filter((path) => /\/(leagues|wagers|head-to-head)$/.test(path));

const readProjectFile = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8');

const redirects = readProjectFile('public/_redirects')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
        const [from, ...target] = line.split(/\s+/);
        return { from, target: target.join(' ') };
    });

// Netlify uses the first rule that matches, and "/leagues/*" also matches "/leagues".
const redirectFor = (url: string) =>
    redirects.find(({ from }) => (from.endsWith('/*') ? `${url}/`.startsWith(from.slice(0, -1)) : from === url))
        ?.target;

const sitemapUrls = Array.from(
    readProjectFile('public/sitemap-static.xml').matchAll(/<loc>(.*?)<\/loc>/g),
    ([, url]) => url,
);

const prerenderedUrls: string[] = JSON.parse(readProjectFile('package.json')).reactSnap.include;

describe('static URL lists', () => {
    it.each(GAME_PAGES)('%s is in the redirects, the sitemap and the prerender list', (path) => {
        expect(redirectFor(path)).toBe('/index.html 200');
        expect(sitemapUrls).toContain(`https://www.usync.gg${path}`);
        expect(prerenderedUrls).toContain(path);
    });

    it.each(PAGES_WITH_DETAIL_PAGES)("%s has the redirect for its results' own pages", (path) => {
        expect(redirectFor(`${path}/some-result`)).toBe('/200.html 200');
    });

    it.each([
        ["a tournament's Event Page", '/tournaments/friday-cup', '/200.html 200'],
        ['the Event Dashboard', '/dashboard', '/200.html 200'],
        ['the tournaments page', '/tournaments/call-of-duty-tournaments', '/index.html 200'],
        ['every tournament', '/tournaments', '/index.html 200'],
    ])('open %s at its own address', (_page, url, target) => {
        expect(redirectFor(url)).toBe(target);
    });

    // So a page added to one list is missed from neither the others nor this test.
    it('have no other game pages', () => {
        const gamePages = [...GAME_PAGES].sort();
        const inGames = (url: string) => url.startsWith('/games/') && !url.endsWith('/*');

        expect(
            redirects
                .map(({ from }) => from)
                .filter(inGames)
                .sort(),
        ).toEqual(gamePages);
        expect(
            sitemapUrls
                .map((url) => new URL(url).pathname)
                .filter(inGames)
                .sort(),
        ).toEqual(gamePages);
        expect(prerenderedUrls.filter(inGames).sort()).toEqual(gamePages);
    });
});
