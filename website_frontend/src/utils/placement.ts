// Placement labels. A Placement is an entrant's finishing position in an
// event's standings (a Results concept, so it lives apart from the money modules).

// 1 -> '1st', 2 -> '2nd', 11 -> '11th', 21 -> '21st', 111 -> '111th'.
export const ordinal = (n: number): string => {
    const tens = n % 100,
        ones = n % 10;
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ones === 1 ? 'st' : ones === 2 ? 'nd' : ones === 3 ? 'rd' : 'th';
    return `${n}${suffix}`;
};
