// The Staff Pass View's URLs, kept together so the route, its links and the way back can't drift.

export const STAFF_PASS_PAGE_ROUTE = 'passes/:eventId';

export const staffPassPageUrl = (eventId: string) => `/admin/passes/${encodeURIComponent(eventId)}`;

export const PASSES_TAB_URL = '/admin/analytics?tab=passes';
