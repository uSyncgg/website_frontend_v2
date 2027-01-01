/** What the last step does with the event, as the steps before it and a refusal word it. */
export type FinishWords = { verb: string; past: string; doing: string; twice: string };

export const PUBLISHING: FinishWords = {
    verb: 'publish',
    past: 'published',
    doing: 'Publishing',
    twice: 'posted twice',
};
export const CONVERTING: FinishWords = {
    verb: 'convert',
    past: 'converted',
    doing: 'Converting',
    twice: 'converted twice',
};

export const notFinishedText = ({ past }: FinishWords): string => `Your event wasn't ${past}.`;

export const fixWhatIsListedText = (words: FinishWords): string =>
    `${notFinishedText(words)} Fix what's listed above, then try again.`;

export const unansweredText = ({ past, twice }: FinishWords): string =>
    `We didn't hear back, so we can't tell if your event was ${past}. Try again: it won't be ${twice}.`;
