type MoneyFormatOptions = { wholeDollars?: boolean };

// Money formatting. Money on uSync is always integer cents; this is the one place that turns
// cents into text ("$1,500.00") and form input into cents, with no float math on the way in.

// { wholeDollars: true } is for short labels like "$5 / player": it drops a ".00" but never hides
// real cents, so "$5.50" still shows both digits.
export const formatMoney = (
    cents: number | null | undefined,
    { wholeDollars = false }: MoneyFormatOptions = {},
): string => {
    const amount = cents ?? 0;
    const showCents = !wholeDollars || amount % 100 !== 0;
    const text = (Math.abs(amount) / 100).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: showCents ? 2 : 0,
        maximumFractionDigits: showCents ? 2 : 0,
    });
    return amount < 0 ? `-${text}` : text;
};

// Reads the digits as text rather than Number(text) * 100, so float error can't change a cent.
// Anything that isn't plainly a money amount (3+ decimals, a minus sign, blank) is null instead of
// a guess, so callers have to decide what an unreadable amount means.
export const parseMoneyInput = (text: string | null | undefined): number | null => {
    const clean = String(text ?? '').replace(/[$,\s]/g, '');
    if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
    const [dollars, cents = ''] = clean.split('.');
    return Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
};

// Cents -> form string, for loading saved money back into a form: 500 -> "5.00", null -> "". No "$"
// or thousands separators. With { wholeDollars: true } amounts with no cents drop the ".00"
// (10000 -> "100"), for fields entered in whole dollars like a guaranteed prize.
export const toMoneyInput = (
    cents: number | null | undefined,
    { wholeDollars = false }: MoneyFormatOptions = {},
): string => {
    if (cents == null) return '';
    const whole = Math.floor(cents / 100),
        rest = cents % 100;
    return wholeDollars && rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, '0')}`;
};
