import { eventFormUrl, readEventFormParams } from './eventFormUrl';

const read = (search: string) => readEventFormParams(new URLSearchParams(search));

describe('a link to the event form', () => {
    it('is the address links have always had, with what it fills in', () => {
        expect(eventFormUrl()).toBe('/host/events/new');
        expect(eventFormUrl({ type: 'tournament', game: 'Call of Duty' })).toBe(
            '/host/events/new?type=tournament&game=Call+of+Duty',
        );
        expect(eventFormUrl({ from: 'evt/1' })).toBe('/host/events/new?from=evt%2F1');
    });

    it('leaves out a type or game the page has none of', () => {
        expect(eventFormUrl({ type: 'lan', game: null })).toBe('/host/events/new?type=lan');
    });

    it('is still read when it names a profile, as saved ones do', () => {
        expect(read('profile=abc&type=lan&game=Call+of+Duty')).toMatchObject({
            eventType: 'lan',
            game: 'call_of_duty',
        });
    });

    it.each(['league', 'wager'])(
        "doesn't fill in a %s, which can't be posted, or a game uSync doesn't have",
        (type) => {
            expect(read(`type=${type}&game=Other`)).toMatchObject({ eventType: undefined, game: undefined });
        },
    );
});
