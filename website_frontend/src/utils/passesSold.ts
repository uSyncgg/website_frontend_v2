/** "1 pass sold." or "1,200 passes sold." */
export const passesSoldText = (count: number): string =>
    count === 1 ? '1 pass sold.' : `${count.toLocaleString('en-US')} passes sold.`;
