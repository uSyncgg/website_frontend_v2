declare global {
    interface Window {
        // Missing when an ad blocker stops the Google tag in public/index.html.
        gtag?: (command: 'event', name: string, params: Record<string, unknown>) => void;
    }
}

const PROD_HOSTNAMES = ['www.usync.gg', 'usync.gg'];

const isTrackedEnv = () => {
    if (window.location.search.includes('ga_debug=1')) {
        sessionStorage.setItem('ga_debug', '1');
    }
    return PROD_HOSTNAMES.includes(window.location.hostname) || sessionStorage.getItem('ga_debug') === '1';
};

function trackEvent(name: string, params: Record<string, unknown> = {}) {
    if (isTrackedEnv() && typeof window.gtag === 'function') {
        const debugFlag = sessionStorage.getItem('ga_debug') === '1' ? { debug_mode: true } : {};
        window.gtag('event', name, { ...params, ...debugFlag });
    }
}

export function trackPageView(path: string) {
    trackEvent('page_view', { page_path: path, page_title: document.title });
}

export function trackJoinNowClick(game: string | undefined, host: string | undefined, url: string) {
    trackEvent('join_now_click', { game, host, destination_url: url });
}

export function trackTournamentJoinClick(host: string, title: string, url: string) {
    trackEvent('tournament_join_now_click', { host, title, destination_url: url });
}

export function trackEventCardClick(destinationPath: string, title: string) {
    trackEvent('event_card_click', { destination_path: destinationPath, title });
}
