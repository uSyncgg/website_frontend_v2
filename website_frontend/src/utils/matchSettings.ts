import type { ApiSchema } from 'types/api';

export type Region = ApiSchema<'TournamentOut'>['regions'][number];

export const REGION_NAMES: Record<Region, string> = {
    ALL: 'All regions',
    NA: 'North America',
    USA: 'United States',
    EU: 'Europe',
    UK: 'United Kingdom',
    APAC: 'Asia-Pacific',
    OCE: 'Oceania',
    SA: 'South America',
    ME: 'Middle East',
};

export const SKILL_LEVELS = ['Novice', 'Amateur', 'Expert', 'Agent', 'Master', 'Challenger'] as const;

/** "North America, Europe", or '' for none. */
export const regionsText = (regions: Region[]): string =>
    regions.includes('ALL') ? REGION_NAMES.ALL : regions.map((region) => REGION_NAMES[region]).join(', ');

/** "Novice, Amateur", or '' for none. An older tournament can have levels that can't be picked any more. */
export const skillLevelsText = (skills: string[]): string =>
    SKILL_LEVELS.every((level) => skills.includes(level)) ? 'All skill levels' : skills.join(', ');
